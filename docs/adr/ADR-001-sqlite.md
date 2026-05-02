# ADR-001: Use SQLite as the Database

**Date:** 2025-01-01
**Status:** Accepted

## Context

We need a relational database for the e-commerce application. Options considered:
- PostgreSQL
- MySQL
- SQLite

For this project the key constraints are:
- Single-node deployment (no cluster needed at current scale)
- Simple developer setup (no separate database server process)
- Demonstrable locally without Docker knowledge
- Assignment requirement allows SQLite for demos

## Decision

Use **SQLite** via the **Node.js 22 built-in `node:sqlite` module** (no native add-ons required).

## Rationale

1. **Zero setup friction** — No separate DB server, no connection strings, no Docker required for development
2. **Node 22 built-in** — Avoids native module compilation issues (`better-sqlite3`, `sqlite3` npm packages both require `node-gyp` and native bindings that can fail on some environments)
3. **Persistent file storage** — Data survives restarts; Docker volume mounts it at `/app/db/ecommerce.db`
4. **Transactional** — Supports `BEGIN TRANSACTION` which we use for atomic order placement
5. **WAL mode** — `PRAGMA journal_mode = WAL` improves concurrent reads
6. **Production path** — Migration to PostgreSQL is straightforward: swap `DatabaseSync` for `pg` pool, keep same SQL syntax (minor dialect differences)

## Consequences

**Positive:**
- Single file to back up
- Developer can `sqlite3 db/ecommerce.db` to inspect data directly
- CI tests run without any DB service containers

**Negative:**
- No horizontal scaling (single writer at a time)
- Limited concurrent write throughput under high load
- WAL mode helps but is not a substitute for a proper RDBMS at scale

**Mitigation:**
- For production scale, replace `config/database.js` with a `pg` (PostgreSQL) connection pool
- All queries already use parameterized prepared statements — portable with minor SQL dialect adjustments
