const { Router } = require('express');
const telegramController = require('../controllers/telegramController');

const router = Router();

// GET /api/telegram/posts - get channel posts
router.get('/posts', telegramController.listPosts);

// GET /api/telegram/posts/:id - single post by ID
router.get('/posts/:id', telegramController.getPost);

module.exports = router;
