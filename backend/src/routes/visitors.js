const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const visitorController = require('../controllers/visitorController');

const router = Router();

// GET /api/visitors - live visitor count (public)
router.get('/', visitorController.count);

// GET /api/visitors/details - detailed visitor info (admin only)
router.get('/details', requireAuth, visitorController.details);

module.exports = router;
