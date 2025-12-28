/**
 * Request ID Middleware
 * Adds unique request ID to each request for tracing
 */

const { v4: uuidv4 } = require("uuid");
const createLogger = require("../utils/logger");
const logger = createLogger("RequestID");

/**
 * Generate or extract request ID
 */
function requestIdMiddleware(req, res, next) {
  // Use existing request ID from header or generate new one
  const requestId = req.headers["x-request-id"] || uuidv4();

  // Attach to request object
  req.requestId = requestId;

  // Add to response headers for client tracking
  res.setHeader("X-Request-ID", requestId);

  // Log request start
  logger.info("Request received", {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });

  // Track response time
  const startTime = Date.now();

  // Log on response finish
  res.on("finish", () => {
    const duration = Date.now() - startTime;

    logger.info("Request completed", {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
    });
  });

  next();
}

module.exports = requestIdMiddleware;
