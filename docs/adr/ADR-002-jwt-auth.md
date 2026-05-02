# ADR-002: Use Stateless JWT for Authentication

**Date:** 2025-01-01
**Status:** Accepted

## Context

The application needs authentication and session management. Options considered:
- Server-side sessions (express-session + Redis/DB store)
- Stateless JWT tokens
- OAuth2 / third-party auth

## Decision

Use **stateless JWT (JSON Web Tokens)** stored in `localStorage` on the client, transmitted as `Authorization: Bearer <token>` headers.

## Rationale

1. **Stateless scaling** — No session store required; any backend instance can validate any token using the shared `JWT_SECRET`
2. **Simplicity** — No Redis dependency, no session table in DB, no sticky sessions on load balancer
3. **Frontend flexibility** — React SPA can attach token to any API request (including cross-origin)
4. **Standard** — JWT is a widely-understood standard; libraries available in every language for future service-to-service calls

## Security Measures

- Passwords hashed with bcrypt (cost factor 12) — resistant to brute force
- JWT signed with HS256 using a strong secret from environment variable
- 7-day expiry on tokens; re-login required after expiry
- On every authenticated request, user existence is re-verified in DB (prevents "ghost tokens" from deleted accounts)
- 401 response clears client-side token and redirects to login (via Axios interceptor)

## Consequences

**Positive:**
- No session state to manage or replicate
- Works naturally with SPA architecture
- Easy to test with curl (`-H "Authorization: Bearer <token>"`)

**Negative:**
- Tokens cannot be invalidated before expiry without a blocklist
- `localStorage` is vulnerable to XSS (mitigated by: no `dangerouslySetInnerHTML`, strict input validation, no inline scripts)

**Future improvement:**
- Implement refresh token rotation with shorter-lived access tokens (15min)
- Add token revocation list in Redis for logout/security events
- Migrate to `httpOnly` cookies to eliminate XSS risk on `localStorage`
