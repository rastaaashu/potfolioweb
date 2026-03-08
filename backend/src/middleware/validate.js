const { ZodError } = require('zod');

/**
 * Zod validation middleware factory.
 *
 * @param {import('zod').ZodSchema} schema - The Zod schema to validate req.body against.
 * @returns {Function} Express middleware that validates the request body.
 */
function validate(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req.body);
      req.body = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
          code: e.code,
        }));

        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            statusCode: 400,
            details,
          },
        });
      }

      next(err);
    }
  };
}

module.exports = { validate };
