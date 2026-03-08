const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const { analyticsLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validate');
const { analyticsEventSchema } = require('../utils/validators');
const analyticsController = require('../controllers/analyticsController');

const router = Router();

// POST /api/analytics/event - track an analytics event
router.post('/event', analyticsLimiter, validate(analyticsEventSchema), analyticsController.trackEvent);

// GET /api/analytics/summary - admin-only analytics summary
router.get('/summary', requireAuth, analyticsController.summary);

module.exports = router;
