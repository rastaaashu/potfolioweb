const { Router } = require('express');
const supabaseService = require('../services/supabaseService');
const { success, error } = require('../utils/response');

const router = Router();

// GET /api/experience - all experience entries, sorted
router.get('/', async (req, res) => {
  try {
    const { data, error: dbError } = await supabaseService
      .from('experience')
      .select('*')
      .order('start_date', { ascending: false });

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch experience', 'EXPERIENCE_LIST_ERROR', 500);
  }
});

// GET /api/experience/current - current role
router.get('/current', async (req, res) => {
  try {
    const { data, error: dbError } = await supabaseService
      .from('experience')
      .select('*')
      .is('end_date', null)
      .order('start_date', { ascending: false })
      .limit(1)
      .single();

    if (dbError) {
      return error(res, 'No current role found', 'EXPERIENCE_CURRENT_NOT_FOUND', 404);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch current experience', 'EXPERIENCE_CURRENT_ERROR', 500);
  }
});

module.exports = router;
