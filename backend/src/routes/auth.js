const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { validate } = require('../middleware/validate');
const { loginSchema } = require('../utils/validators');
const supabaseService = require('../services/supabaseService');
const { success, error } = require('../utils/response');

const router = Router();

// POST /api/auth/login - authenticate user
router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data, error: authError } = await supabaseService.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return error(res, 'Invalid credentials', 'AUTH_INVALID', 401);
    }

    return success(res, {
      user: data.user,
      session: data.session,
    });
  } catch (err) {
    return error(res, 'Login failed', 'AUTH_LOGIN_ERROR', 500);
  }
});

// POST /api/auth/logout - clear auth session
router.post('/logout', async (req, res) => {
  try {
    await supabaseService.auth.signOut();
    return success(res, null, { message: 'Logged out successfully' });
  } catch (err) {
    return error(res, 'Logout failed', 'AUTH_LOGOUT_ERROR', 500);
  }
});

// GET /api/auth/me - get current authenticated user
router.get('/me', requireAuth, async (req, res) => {
  try {
    return success(res, { user: req.user });
  } catch (err) {
    return error(res, 'Failed to fetch user', 'AUTH_ME_ERROR', 500);
  }
});

module.exports = router;
