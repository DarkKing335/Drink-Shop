const rateLimit = require("express-rate-limit");

// Environment check
const isProduction = process.env.NODE_ENV === "production";

/**
 * General API rate limiter
 * Prevents abuse and DDoS attacks on all API endpoints
 *
 * Production: 100 requests per 15 minutes per IP
 * Development: 1000 requests per 15 minutes per IP
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? 100 : 1000,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests from this IP, please try again later.",
      retryAfter: "15 minutes",
    });
  },
});

/**
 * Strict rate limiter for authentication endpoints
 * Prevents brute force attacks on login/register/password reset
 *
 * Production: 5 failed attempts per 15 minutes per IP
 * Development: DISABLED for easier testing
 *
 * Note: Successful requests are not counted
 */
const authLimiter = isProduction ? rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  skipSuccessfulRequests: true, // Don't count successful authentication
  message: {
    success: false,
    message:
      "Too many authentication attempts, please try again after 15 minutes.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message:
        "Too many authentication attempts, please try again after 15 minutes.",
      retryAfter: "15 minutes",
    });
  },
}) : (req, res, next) => next(); // No rate limiting in development

/**
 * Moderate rate limiter for creating resources
 * Prevents spam and abuse on POST/PUT endpoints
 *
 * Production: 10 requests per minute per IP
 * Development: 100 requests per minute per IP
 */
const createLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: isProduction ? 10 : 100,
  message: {
    success: false,
    message: "Too many requests, please slow down.",
    retryAfter: "1 minute",
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests, please slow down.",
      retryAfter: "1 minute",
    });
  },
});

/**
 * Strict rate limiter for file uploads
 * Prevents storage abuse and bandwidth exhaustion
 *
 * Production: 5 uploads per minute per IP
 * Development: 50 uploads per minute per IP
 */
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: isProduction ? 5 : 50,
  message: {
    success: false,
    message: "Too many upload requests, please try again later.",
    retryAfter: "1 minute",
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many upload requests, please try again later.",
      retryAfter: "1 minute",
    });
  },
});

/**
 * Very strict limiter for password reset requests
 * Prevents abuse of password reset functionality
 *
 * Production: 3 requests per hour per IP
 * Development: 30 requests per hour per IP
 */
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: isProduction ? 3 : 30,
  message: {
    success: false,
    message: "Too many password reset requests, please try again after 1 hour.",
    retryAfter: "1 hour",
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message:
        "Too many password reset requests, please try again after 1 hour.",
      retryAfter: "1 hour",
    });
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  createLimiter,
  uploadLimiter,
  passwordResetLimiter,
};
