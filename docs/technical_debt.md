# Technical Debt

## TD-001: No Automated Unit/Integration Tests
**Severity:** High  
**Type:** Testing gap

**Description:** The application has no `jest`/`vitest` tests. The CI pipeline currently runs smoke tests via curl, but there are no unit tests for controllers, middleware, or validation logic, and no integration tests for the full request/response cycle.

**Risk:** Regressions go undetected until they reach production. Refactoring is risky without a safety net.

**Paydown plan:**
1. Add `supertest` + `jest` to backend dev dependencies
2. Write unit tests for `authMiddleware`, `adminMiddleware`, `validation.js`
3. Write integration tests for each controller (happy path + error paths)
4. Add `vitest` + `@testing-library/react` to frontend
5. Write component tests for `ProductCard`, `Cart`, `Login`
6. Target: 70% coverage gate in CI within 2 sprints

---

## TD-002: No Refresh Token / Token Rotation
**Severity:** Medium  
**Type:** Security

**Description:** JWTs have a 7-day lifetime with no refresh mechanism. If a token is stolen, the attacker has a 7-day window. There is no way to invalidate a specific token without rotating the entire secret.

**Paydown plan:**
1. Add `refresh_tokens` table (token hash, user_id, expires_at, revoked)
2. Issue short-lived access tokens (15 min) + long-lived refresh tokens (30 days)
3. Add `POST /api/v1/auth/refresh` endpoint
4. Update Axios interceptor to auto-refresh on 401
5. Add `POST /api/v1/auth/logout` to revoke refresh token

---

## TD-003: In-Memory Caching Not Implemented
**Severity:** Medium  
**Type:** Performance

**Description:** The product listing endpoint hits SQLite on every request. Under moderate load, this is fine, but a caching layer would improve throughput and reduce DB pressure.

**Paydown plan:**
1. Add `node-cache` or Redis client (if Redis available)
2. Cache `GET /products` responses with 30-second TTL
3. Invalidate cache on product create/update/delete
4. Add cache hit/miss headers for observability

---

## TD-004: No Pagination on List Endpoints
**Severity:** Medium  
**Type:** Scalability

**Description:** `GET /products` and `GET /orders` return all records. With thousands of products, this becomes a performance and UX problem.

**Paydown plan:**
1. Add `?page=1&limit=20` query params to `/products` and `/orders`
2. Return `{ products, total, page, limit, pages }` in response
3. Add pagination controls to frontend product grid and orders list

---

## TD-005: No Structured Logging
**Severity:** Low  
**Type:** Observability

**Description:** Console.log is used for logging. In production, logs should be structured JSON with request ID, timestamp, level, and context for log aggregation systems (CloudWatch, Datadog, etc.).

**Paydown plan:**
1. Add `pino` logger
2. Replace all `console.log/error` with structured log calls
3. Add request ID middleware (generate UUID per request, attach to `req.id`)
4. Include `request_id` in all log lines and error responses

---

## TD-006: Image Upload Not Implemented
**Severity:** Low  
**Type:** Feature gap

**Description:** Products accept an `image_url` field pointing to external URLs. There is no file upload capability, requiring admins to host images externally.

**Paydown plan:**
1. Add `multer` for multipart form handling
2. Store images in S3-compatible object storage (or local disk for dev)
3. Return a hosted URL from the upload endpoint
4. Update admin product form to support file upload with preview
