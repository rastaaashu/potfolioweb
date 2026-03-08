const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { projectSchema } = require('../utils/validators');
const projectsController = require('../controllers/projectsController');

const router = Router();

// GET /api/projects - list projects (optional ?category filter)
router.get('/', projectsController.list);

// GET /api/projects/featured - featured projects only
router.get('/featured', projectsController.featured);

// GET /api/projects/:slug - single project by slug
router.get('/:slug', projectsController.getBySlug);

// POST /api/projects - create project (auth required)
router.post('/', requireAuth, validate(projectSchema), projectsController.create);

// PUT /api/projects/:id - update project (auth required)
router.put('/:id', requireAuth, validate(projectSchema), projectsController.update);

// DELETE /api/projects/:id - delete project (auth required)
router.delete('/:id', requireAuth, projectsController.remove);

module.exports = router;
