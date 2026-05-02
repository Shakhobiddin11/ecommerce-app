/**
 * Simple in-memory cache with TTL (Time To Live)
 * Used to cache read-heavy endpoints like GET /products
 *
 * Week 7 — Scalability/Performance requirement:
 * Caching reduces DB hits on the most-read endpoint.
 * Cache is invalidated on any write (create/update/delete product).
 */

const store = new Map();

/**
 * Get a cached value. Returns null if missing or expired.
 */
function get(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

/**
 * Set a cached value with a TTL in seconds (default 30s).
 */
function set(key, value, ttlSeconds = 30) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
    createdAt: Date.now(),
  });
}

/**
 * Delete a specific key.
 */
function del(key) {
  store.delete(key);
}

/**
 * Delete all keys that start with a given prefix.
 * Used to invalidate all cached product queries at once.
 */
function invalidatePrefix(prefix) {
  let count = 0;
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
      count++;
    }
  }
  return count;
}

/**
 * Return cache stats — useful for observability.
 */
function stats() {
  const now = Date.now();
  let active = 0;
  let expired = 0;
  for (const entry of store.values()) {
    if (now > entry.expiresAt) expired++;
    else active++;
  }
  return { total: store.size, active, expired };
}

module.exports = { get, set, del, invalidatePrefix, stats };