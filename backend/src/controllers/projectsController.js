const supabaseService = require('../services/supabaseService');
const cacheService = require('../services/cacheService');
const { success, error } = require('../utils/response');

const CACHE_PREFIX = 'projects';

/**
 * GET /api/projects
 * List projects, optionally filtered by ?category
 */
async function list(req, res) {
  try {
    const { category } = req.query;
    const cacheKey = `${CACHE_PREFIX}:list:${category || 'all'}`;

    const cached = await cacheService.get(cacheKey);
    if (cached) return success(res, cached);

    let query = supabaseService
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error: dbError } = await query;

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    await cacheService.set(cacheKey, data, 300);
    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch projects', 'PROJECTS_LIST_ERROR', 500);
  }
}

/**
 * GET /api/projects/featured
 * Return featured projects only.
 */
async function featured(req, res) {
  try {
    const cacheKey = `${CACHE_PREFIX}:featured`;

    const cached = await cacheService.get(cacheKey);
    if (cached) return success(res, cached);

    const { data, error: dbError } = await supabaseService
      .from('projects')
      .select('*')
      .eq('featured', true)
      .order('created_at', { ascending: false });

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    await cacheService.set(cacheKey, data, 300);
    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch featured projects', 'PROJECTS_FEATURED_ERROR', 500);
  }
}

/**
 * GET /api/projects/:slug
 * Return a single project by slug.
 */
async function getBySlug(req, res) {
  try {
    const { slug } = req.params;

    const { data, error: dbError } = await supabaseService
      .from('projects')
      .select('*')
      .eq('slug', slug)
      .single();

    if (dbError) {
      return error(res, 'Project not found', 'PROJECT_NOT_FOUND', 404);
    }

    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to fetch project', 'PROJECT_GET_ERROR', 500);
  }
}

/**
 * POST /api/projects
 * Create a new project.
 */
async function create(req, res) {
  try {
    const { data, error: dbError } = await supabaseService
      .from('projects')
      .insert(req.body)
      .select()
      .single();

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    await cacheService.invalidatePrefix(CACHE_PREFIX);
    return success(res, data, {}, 201);
  } catch (err) {
    return error(res, 'Failed to create project', 'PROJECT_CREATE_ERROR', 500);
  }
}

/**
 * PUT /api/projects/:id
 * Update an existing project.
 */
async function update(req, res) {
  try {
    const { id } = req.params;

    const { data, error: dbError } = await supabaseService
      .from('projects')
      .update(req.body)
      .eq('id', id)
      .select()
      .single();

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    await cacheService.invalidatePrefix(CACHE_PREFIX);
    return success(res, data);
  } catch (err) {
    return error(res, 'Failed to update project', 'PROJECT_UPDATE_ERROR', 500);
  }
}

/**
 * DELETE /api/projects/:id
 * Delete a project.
 */
async function remove(req, res) {
  try {
    const { id } = req.params;

    const { error: dbError } = await supabaseService
      .from('projects')
      .delete()
      .eq('id', id);

    if (dbError) {
      return error(res, dbError.message, 'DB_ERROR', 500);
    }

    await cacheService.invalidatePrefix(CACHE_PREFIX);
    return success(res, null, { message: 'Project deleted' });
  } catch (err) {
    return error(res, 'Failed to delete project', 'PROJECT_DELETE_ERROR', 500);
  }
}

module.exports = { list, featured, getBySlug, create, update, remove };
