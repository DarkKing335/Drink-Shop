/**
 * API Security Middleware
 * Provides additional security layers for API endpoints
 */

const rateLimit = require("express-rate-limit");
const { HTTP_STATUS, ERROR_MESSAGES } = require("../utils/constants");

/**
 * Rate limiter for payment endpoints
 * Prevents payment spam and fraud attempts
 */
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per 15 minutes
  message: {
    success: false,
    message: ERROR_MESSAGES.TOO_MANY_REQUESTS,
    details: "Too many payment requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for MoMo callback
    return req.path.includes("/callback");
  },
});

/**
 * Rate limiter for authentication endpoints
 * DISABLED for development/testing
 */
const authLimiter = (req, res, next) => next(); // No rate limiting

/**
 * Rate limiter for contact form submissions
 * Prevents spam
 */
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 submissions per hour
  message: {
    success: false,
    message: ERROR_MESSAGES.TOO_MANY_REQUESTS,
    details: "Too many contact submissions. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Validate request body size
 * Prevents large payload attacks
 */
const validateBodySize = (maxSize = 1024 * 1024) => {
  return (req, res, next) => {
    const contentLength = req.headers["content-length"];

    if (contentLength && parseInt(contentLength) > maxSize) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: `Request body too large. Maximum ${maxSize} bytes allowed.`,
      });
    }

    next();
  };
};

/**
 * Validate content type for POST/PUT requests
 * Ensures proper content type headers
 */
const validateContentType = (allowedTypes = ["application/json"]) => {
  return (req, res, next) => {
    if (["POST", "PUT", "PATCH"].includes(req.method)) {
      // Skip Content-Type validation for PATCH requests without body
      if (
        req.method === "PATCH" &&
        (!req.headers["content-type"] || req.headers["content-length"] === "0")
      ) {
        return next();
      }

      const contentType = req.headers["content-type"];

      if (!contentType) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: ERROR_MESSAGES.INVALID_INPUT,
          details: "Content-Type header is required",
        });
      }

      const isAllowed = allowedTypes.some((type) => contentType.includes(type));

      if (!isAllowed && !contentType.includes("multipart/form-data")) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: ERROR_MESSAGES.INVALID_INPUT,
          details: `Content-Type must be one of: ${allowedTypes.join(", ")}`,
        });
      }
    }

    next();
  };
};

/**
 * CORS validation middleware
 * Validates origin header for sensitive operations
 */
const validateOrigin = (req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",")
    : ["http://localhost:3000"];

  // Skip in development
  if (process.env.NODE_ENV === "development") {
    return next();
  }

  if (!origin || !allowedOrigins.includes(origin)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      message: ERROR_MESSAGES.FORBIDDEN,
      details: "Invalid origin",
    });
  }

  next();
};

/**
 * Sanitize query parameters
 * Removes dangerous query parameters
 */
const sanitizeQuery = (req, res, next) => {
  const dangerousParams = ["$where", "mapReduce", "$function"];

  for (const param of dangerousParams) {
    if (req.query[param]) {
      delete req.query[param];
    }
  }

  next();
};

module.exports = {
  paymentLimiter,
  authLimiter,
  contactLimiter,
  validateBodySize,
  validateContentType,
  validateOrigin,
  sanitizeQuery,
};
