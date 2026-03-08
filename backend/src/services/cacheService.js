/**
 * Redis cache helpers for RastamanOS Express backend.
 * Gracefully handles Redis being unavailable by skipping caching.
 */

const redis = require('../config/redis');

/**
 * Check if Redis is connected and usable.
 */
const isAvailable = () => {
  return redis && redis.status === 'ready';
};

/**
 * Get a value from Redis, parsed from JSON.
 * @param {string} key
 * @returns {*} Parsed value or null
 */
const get = async (key) => {
  if (!isAvailable()) return null;

  try {
    const raw = await redis.get(key);
    if (raw === null) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[cache] GET error for key "${key}":`, err.message);
    return null;
  }
};

/**
 * Set a value in Redis as JSON with an optional TTL.
 * @param {string} key
 * @param {*} value - Will be JSON-stringified
 * @param {number} ttl - Time to live in seconds
 */
const set = async (key, value, ttl) => {
  if (!isAvailable()) return;

  try {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await redis.set(key, serialized, 'EX', ttl);
    } else {
      await redis.set(key, serialized);
    }
  } catch (err) {
    console.warn(`[cache] SET error for key "${key}":`, err.message);
  }
};

/**
 * Delete a key from Redis.
 * @param {string} key
 */
const del = async (key) => {
  if (!isAvailable()) return;

  try {
    await redis.del(key);
  } catch (err) {
    console.warn(`[cache] DEL error for key "${key}":`, err.message);
  }
};

/**
 * Cache-aside pattern: return cached value or fetch, cache, and return.
 * @param {string} key - Cache key
 * @param {number} ttl - TTL in seconds
 * @param {Function} fetchFn - Async function to call on cache miss
 * @returns {*} Cached or freshly fetched value
 */
const getOrSet = async (key, ttl, fetchFn) => {
  const cached = await get(key);
  if (cached !== null) return cached;

  const fresh = await fetchFn();
  await set(key, fresh, ttl);
  return fresh;
};

module.exports = { get, set, del, getOrSet };
