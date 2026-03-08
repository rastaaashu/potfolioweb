const analyticsService = require('../services/analyticsService');
const { success, error } = require('../utils/response');

/**
 * POST /api/analytics/event
 * Track an analytics event.
 */
async function trackEvent(req, res) {
  try {
    const eventData = {
      ...req.body,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    };

    const data = await analyticsService.trackEvent(eventData);
    return success(res, data, {}, 201);
  } catch (err) {
    return error(res, 'Failed to track event', 'ANALYTICS_TRACK_ERROR', 500);
  }
}

/**
 * GET /api/analytics/summary
 * Return analytics summary (admin only).
 */
async function summary(req, res) {
  try {
    const { period = '7d' } = req.query;
    const data = await analyticsService.getSummary(period);
    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch analytics summary', 'ANALYTICS_SUMMARY_ERROR', 500);
  }
}

module.exports = { trackEvent, summary };
