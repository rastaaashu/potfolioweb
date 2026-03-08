const supabaseService = require('../services/supabaseService');
const { success, error } = require('../utils/response');

/**
 * GET /api/visitors
 * Return live visitor count.
 */
async function count(req, res) {
  try {
    const { count: visitorCount, error: dbError } = await supabaseService
      .from('visitors')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', new Date(Date.now() - 5 * 60 * 1000).toISOString());

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, { count: visitorCount });
  } catch (err) {
    return error(res, 'Failed to fetch visitor count', 'VISITOR_COUNT_ERROR', 500);
  }
}

/**
 * GET /api/visitors/details
 * Return detailed visitor information (admin only).
 */
async function details(req, res) {
  try {
    const { data, error: dbError } = await supabaseService
      .from('visitors')
      .select('*')
      .gte('last_seen', new Date(Date.now() - 5 * 60 * 1000).toISOString())
      .order('last_seen', { ascending: false });

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch visitor details', 'VISITOR_DETAILS_ERROR', 500);
  }
}

module.exports = { count, details };
