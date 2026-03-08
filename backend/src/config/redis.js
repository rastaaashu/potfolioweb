const Redis = require('ioredis');
const env = require('./env');

// In-memory fallback cache
const memoryCache = new Map();
const memoryCacheTTL = new Map();

const fallbackClient = {
  _isMemoryFallback: true,

  async get(key) {
    const expiry = memoryCacheTTL.get(key);
    if (expiry && Date.now() > expiry) {
      memoryCache.delete(key);
      memoryCacheTTL.delete(key);
      return null;
    }
    return memoryCache.get(key) || null;
  },

  async set(key, value, ...args) {
    memoryCache.set(key, value);
    // Handle EX (seconds) TTL argument
    const exIndex = args.indexOf('EX');
    if (exIndex !== -1 && args[exIndex + 1]) {
      memoryCacheTTL.set(key, Date.now() + args[exIndex + 1] * 1000);
    }
    return 'OK';
  },

  async del(key) {
    memoryCache.delete(key);
    memoryCacheTTL.delete(key);
    return 1;
  },

  async incr(key) {
    const val = parseInt(memoryCache.get(key) || '0', 10) + 1;
    memoryCache.set(key, String(val));
    return val;
  },

  async expire(key, seconds) {
    memoryCacheTTL.set(key, Date.now() + seconds * 1000);
    return 1;
  },

  async keys(pattern) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    return [...memoryCache.keys()].filter((k) => regex.test(k));
  },

  async flushall() {
    memoryCache.clear();
    memoryCacheTTL.clear();
    return 'OK';
  },
};

let redis;

if (env.REDIS_URL) {
  try {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 3) return null; // Stop retrying after 3 attempts
        return Math.min(times * 200, 2000);
      },
      tls: env.REDIS_URL.startsWith('rediss://') ? {} : undefined,
    });

    redis.on('error', (err) => {
      console.error('[Redis] Connection error:', err.message);
    });

    redis.on('connect', () => {
      console.log('[Redis] Connected to Upstash');
    });
  } catch (err) {
    console.warn('[Redis] Failed to initialize, falling back to in-memory cache:', err.message);
    redis = fallbackClient;
  }
} else {
  console.warn('[Redis] REDIS_URL not set, using in-memory cache fallback');
  redis = fallbackClient;
}

module.exports = redis;
