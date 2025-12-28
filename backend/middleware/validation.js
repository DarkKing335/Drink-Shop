/**
 * Validation Middleware
 * Centralized request validation
 */

const { validationResult } = require("express-validator");
const { HTTP_STATUS, ERROR_MESSAGES } = require("../utils/constants");

/**
 * Handle validation errors from express-validator
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.param,
      message: err.msg,
      value: err.value,
    }));

    return res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
      success: false,
      message: ERROR_MESSAGES.INVALID_INPUT,
      errors: formattedErrors,
    });
  }

  next();
}

/**
 * Validate pagination parameters
 */
function validatePagination(req, res, next) {
  const { page, limit } = req.query;

  if (page) {
    const pageNum = parseInt(page, 10);
    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }
    if (pageNum > 1000) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Page number too large (max: 1000)",
      });
    }
  }

  if (limit) {
    const limitNum = parseInt(limit, 10);
    if (isNaN(limitNum) || limitNum < 1) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Limit must be a positive integer",
      });
    }
    if (limitNum > 100) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Limit too large (max: 100)",
      });
    }
  }

  next();
}

/**
 * Validate MongoDB ObjectId
 */
function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const id = req.params[paramName];

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Invalid ID format",
      });
    }

    next();
  };
}

module.exports = {
  handleValidationErrors,
  validatePagination,
  validateObjectId,
};
