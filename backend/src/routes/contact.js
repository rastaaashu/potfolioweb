const { Router } = require('express');
const { contactLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validate');
const { contactSchema } = require('../utils/validators');
const contactController = require('../controllers/contactController');

const router = Router();

// POST /api/contact - submit contact form
router.post('/', contactLimiter, validate(contactSchema), contactController.submit);

module.exports = router;
