const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { blogPostSchema } = require('../utils/validators');
const supabaseService = require('../services/supabaseService');
const { success, error } = require('../utils/response');

const router = Router();

// GET /api/blog - published blog posts
router.get('/', async (req, res) => {
  try {
    const { data, error: dbError } = await supabaseService
      .from('blog_posts')
      .select('*')
      .eq('published', true)
      .order('created_at', { ascending: false });

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch blog posts', 'BLOG_LIST_ERROR', 500);
  }
});

// GET /api/blog/:slug - single post by slug
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    const { data, error: dbError } = await supabaseService
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .single();

    if (dbError) {
      return error(res, 'Blog post not found', 'BLOG_NOT_FOUND', 404);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch blog post', 'BLOG_GET_ERROR', 500);
  }
});

// POST /api/blog - create post (auth required)
router.post('/', requireAuth, validate(blogPostSchema), async (req, res) => {
  try {
    const { data, error: dbError } = await supabaseService
      .from('blog_posts')
      .insert(req.body)
      .select()
      .single();

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data, {}, 201);
  } catch (err) {
    return error(res, 'Failed to create blog post', 'BLOG_CREATE_ERROR', 500);
  }
});

// PUT /api/blog/:id - update post (auth required)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error: dbError } = await supabaseService
      .from('blog_posts')
      .update(req.body)
      .eq('id', id)
      .select()
      .single();

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to update blog post', 'BLOG_UPDATE_ERROR', 500);
  }
});

module.exports = router;
