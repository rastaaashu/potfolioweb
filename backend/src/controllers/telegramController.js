const telegramService = require('../services/telegramService');
const cacheService = require('../services/cacheService');
const { success, error } = require('../utils/response');

const CACHE_PREFIX = 'telegram';

/**
 * GET /api/telegram/posts
 * Fetch and return Telegram channel posts.
 */
async function listPosts(req, res) {
  try {
    const cacheKey = `${CACHE_PREFIX}:posts`;

    const cached = await cacheService.get(cacheKey);
    if (cached) return success(res, cached);

    const posts = await telegramService.getChannelPosts();

    await cacheService.set(cacheKey, posts, 300);
    return success(res, posts);
  } catch (err) {
    return error(res, 'Failed to fetch Telegram posts', 'TELEGRAM_LIST_ERROR', 500);
  }
}

/**
 * GET /api/telegram/posts/:id
 * Fetch a single Telegram post by ID.
 */
async function getPost(req, res) {
  try {
    const { id } = req.params;
    const post = await telegramService.getPost(id);

    if (!post) {
      return error(res, 'Post not found', 'TELEGRAM_POST_NOT_FOUND', 404);
    }

    return success(res, post);
  } catch (err) {
    return error(res, 'Failed to fetch Telegram post', 'TELEGRAM_GET_ERROR', 500);
  }
}

module.exports = { listPosts, getPost };
