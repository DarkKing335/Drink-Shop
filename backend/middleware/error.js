const createLogger = require("../utils/logger");
const { HTTP_STATUS, ERROR_MESSAGES } = require("../utils/constants");

const logger = createLogger("ErrorHandler");

const errorHandler = (err, req, res, next) => {
  let statusCode =
    res.statusCode === 200 ? HTTP_STATUS.INTERNAL_SERVER_ERROR : res.statusCode;
  let message = err.message;

  // Log error with request ID for tracing
  logger.error("Error occurred", err, {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userId: req.user?._id,
  });

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    statusCode = HTTP_STATUS.NOT_FOUND;
    message = ERROR_MESSAGES.NOT_FOUND;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} ${ERROR_MESSAGES.ALREADY_EXISTS}`;
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = HTTP_STATUS.UNPROCESSABLE_ENTITY;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = ERROR_MESSAGES.TOKEN_INVALID;
  }

  if (err.name === "TokenExpiredError") {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = ERROR_MESSAGES.TOKEN_EXPIRED;
  }

  // Multer errors
  if (err.name === "MulterError") {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "File too large. Maximum size is 5MB";
    } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
      message = "Unexpected file field";
    }
  }

  // Send error response with request ID for tracing
  res.status(statusCode).json({
    success: false,
    message: message,
    requestId: req.requestId,
    timestamp: new Date().toISOString(),
    path: req.path,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
};

module.exports = errorHandler;
