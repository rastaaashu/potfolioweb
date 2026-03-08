/**
 * Standardized API response helpers for RastamanOS Express backend.
 */

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {*} data - Response payload
 * @param {object} meta - Optional metadata
 * @param {number} statusCode - HTTP status (default 200)
 */
const success = (res, data, meta = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    meta,
  });
};

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {string} message - Human-readable error message
 * @param {string} code - Machine-readable error code
 * @param {number} statusCode - HTTP status (default 500)
 */
const error = (res, message, code = 'ERROR', statusCode = 500) => {
  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
    },
  });
};

/**
 * Send a paginated success response.
 * @param {import('express').Response} res
 * @param {Array} data - Page of results
 * @param {number} total - Total number of records
 * @param {number} page - Current page (1-based)
 * @param {number} limit - Items per page
 */
const paginated = (res, data, total, page, limit) => {
  const totalPages = Math.ceil(total / limit);

  return res.status(200).json({
    success: true,
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
};

module.exports = { success, error, paginated };
