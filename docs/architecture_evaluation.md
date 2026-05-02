# Architecture Evaluation

## Scenario 1: Traffic Spike — Flash Sale Event

**Context:** A promotional email goes out to 10,000 subscribers; within 5 minutes, 2,000 concurrent users hit the product listing and add-to-cart endpoints.

**Risk:** SQLite has limited concurrent write throughput. Every cart addition and order placement is a write. Under high concurrency, writes will queue, response times will spike, and some requests may timeout.

**Current behavior:** WAL mode improves read concurrency, but write locks are still exclusive. Under 2,000 concurrent users, P99 latency for cart writes could exceed 5 seconds.

**Mitigations:**
1. **Short term** — Add in-memory response caching for `GET /products` (TTL 30s) to reduce read pressure; product listings are the highest-volume read
2. **Medium term** — Migrate to PostgreSQL with a connection pool (pg + pgBouncer); Postgres handles hundreds of concurrent writes comfortably
3. **Long term** — Extract cart service as a separate stateless service backed by Redis for O(1) cart operations; keep SQLite/Postgres only for orders

**Monitoring signals:** Watch `response_time_p99` on `/api/v1/cart` and `/api/v1/orders`; alert at > 2000ms.

---

## Scenario 2: Dependency Failure — Database Unavailable

**Context:** The SQLite file becomes inaccessible (disk full, volume unmount, filesystem corruption). All API requests requiring DB access fail.

**Risk:** Without a DB health check, the backend returns unstructured 500 errors (or crashes), giving users no actionable feedback.

**Current behavior:**
- `/health` returns `{ status: "ok" }` even if DB is down (liveness only)
- `/ready` checks DB connectivity and returns 503 if DB fails
- Unhandled DB errors in controllers return `{ error: "Internal server error" }` with 500 status

**Mitigations:**
1. **Implemented** — `/ready` endpoint queries the DB; load balancers/orchestrators can use it to stop routing traffic to unhealthy instances
2. **Implemented** — Global error handler in `server.js` catches unhandled errors and returns structured 500 responses
3. **Improvement** — Add circuit breaker around DB calls; after N consecutive failures, fast-fail with 503 instead of waiting for timeout
4. **Improvement** — Structured JSON logs include `request_id`, `error_type`, and stack trace for rapid diagnosis

**Recovery path:** Remount volume / free disk space → container health check recovers → `/ready` passes → traffic resumes.

---

## Scenario 3: Security Incident — JWT Secret Compromise

**Context:** The `JWT_SECRET` environment variable is accidentally committed to a public repository or leaked via a log line.

**Risk:** An attacker can forge valid JWT tokens for any user ID including admins, gaining full admin access to the store.

**Current behavior:** All JWTs are signed with `JWT_SECRET`; there is no token revocation mechanism. Compromised tokens remain valid until expiry (7 days).

**Mitigations:**
1. **Immediate** — Rotate `JWT_SECRET` (change env var + restart); all existing tokens become invalid immediately (signature mismatch), forcing all users to re-login
2. **Implemented** — `JWT_SECRET` is loaded from environment variable, never hardcoded; `.env` is in `.gitignore`
3. **Improvement** — Implement short-lived access tokens (15 min) + refresh token rotation stored in DB; compromise window is reduced to 15 minutes
4. **Improvement** — Add `jti` (JWT ID) claim and a DB revocation table; allows individual token invalidation without rotating the secret
5. **Improvement** — Use asymmetric signing (RS256) so only the backend can sign tokens; public key can be safely distributed to downstream services

**Detection:** Monitor for unusual admin API activity (bulk product deletions, order status changes at scale) and alert on anomaly.
