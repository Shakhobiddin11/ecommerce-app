# Performance Test Results

**Date:** 2026-05-02T18:13:57.869Z
**Concurrency:** 10 parallel requests
**Rounds:** 5 measured batches per endpoint

## Results

| Endpoint | Avg (ms) | P50 (ms) | P95 (ms) | P99 (ms) | Cache HITs |
|----------|----------|----------|----------|----------|------------|
| GET /products (no filter) | 4.37 | 4.46 | 7.34 | 8.08 | 50/50 |
| GET /products (sort) | 7.06 | 6.61 | 15.28 | 16.45 | 50/50 |
| GET /products (category filter) | 5.48 | 5.06 | 11.03 | 12.1 | 50/50 |
| GET /products/categories | 5.68 | 4.98 | 12.27 | 13.22 | 50/50 |
| GET /health (baseline) | 2.45 | 2.32 | 4.38 | 4.6 | 0/50 |

## Caching Strategy

- `GET /api/v1/products` responses are cached in-memory for **30 seconds**
- `GET /api/v1/products/categories` cached for **60 seconds**
- Cache is **invalidated immediately** on any product create / update / delete
- Cache key includes query parameters (category, search, sort) so filtered results are cached independently
- Response header `X-Cache: HIT` or `X-Cache: MISS` indicates cache status

## Interpretation

Cache HITs show near-zero DB latency. Under real load where the same product list
is read many times per second, this eliminates redundant SQLite queries entirely.
For a production migration to PostgreSQL, the same cache layer would apply.