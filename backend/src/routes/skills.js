const { Router } = require('express');
const supabaseService = require('../services/supabaseService');
const { success, error } = require('../utils/response');

const router = Router();

// GET /api/skills - all skills (optional ?category filter)
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;

    let query = supabaseService
      .from('skills')
      .select('*')
      .order('name', { ascending: true });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error: dbError } = await query;

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch skills', 'SKILLS_LIST_ERROR', 500);
  }
});

// GET /api/skills/categories - list skill categories
router.get('/categories', async (req, res) => {
  try {
    const { data, error: dbError } = await supabaseService
      .from('skills')
      .select('category');

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    const categories = [...new Set(data.map((s) => s.category))];
    return success(res, categories);
  } catch (err) {
    return error(res, 'Failed to fetch skill categories', 'SKILLS_CATEGORIES_ERROR', 500);
  }
});

module.exports = router;
