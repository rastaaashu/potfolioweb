/**
 * Analytics event processing for RastamanOS Express backend.
 */

const crypto = require('crypto');
const supabaseService = require('./supabaseService');
const cache = require('./cacheService');

/**
 * Track an analytics event: save to DB and increment Redis counters.
 * @param {object} eventData - Validated analytics event data
 */
const trackEvent = async (eventData) => {
  // Persist to database
  const event = await supabaseService.createAnalyticsEvent(eventData);

  // Increment Redis counters (best-effort)
  try {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    await cache.set(
      `analytics:counter:${today}:${eventData.event_type}`,
      ((await cache.get(`analytics:counter:${today}:${eventData.event_type}`)) || 0) + 1,
      86400 * 7 // keep counters for 7 days
    );
    await cache.set(
      `analytics:counter:${today}:total`,
      ((await cache.get(`analytics:counter:${today}:total`)) || 0) + 1,
      86400 * 7
    );
  } catch (err) {
    console.warn('[analytics] Redis counter increment failed:', err.message);
  }

  return event;
};

/**
 * Get an analytics summary for the given number of days.
 * Results are cached in Redis for 5 minutes.
 * @param {number} days - Number of days to aggregate (default 30)
 */
const getSummary = async (days = 30) => {
  const cacheKey = `analytics:summary:${days}d`;

  return cache.getOrSet(cacheKey, 300, async () => {
    return supabaseService.getAnalyticsSummary(days);
  });
};

/**
 * Hash an IP address with SHA-256 for privacy.
 * @param {string} ip - Raw IP address
 * @returns {string} Hex-encoded SHA-256 hash
 */
const hashIP = (ip) => {
  return crypto.createHash('sha256').update(ip).digest('hex');
};

/**
 * Detect the country of an IP address using ip-api.com (free, no key required).
 * @param {string} ip - IP address to look up
 * @returns {{ country: string, countryCode: string, city: string, region: string } | null}
 */
const detectCountry = async (ip) => {
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=country,countryCode,city,regionName`);
    const data = await res.json();

    if (data.country) {
      return {
        country: data.country,
        countryCode: data.countryCode,
        city: data.city,
        region: data.regionName,
      };
    }

    return null;
  } catch (err) {
    console.warn('[analytics] IP geolocation failed:', err.message);
    return null;
  }
};

module.exports = {
  trackEvent,
  getSummary,
  hashIP,
  detectCountry,
};
