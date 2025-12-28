const jwt = require("jsonwebtoken");
const User = require("../models/User");
const createLogger = require("../utils/logger");
const logger = createLogger("AuthMiddleware");

const protect = async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - No token provided",
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized - User not found",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - Invalid token",
    });
  }
};

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!roles.includes(req.user.role.toLowerCase())) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route`,
      });
    }

    next();
  };
};

// Optional authentication - attaches user if token is valid, but doesn't fail if no token
const optionalProtect = async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // No token is fine for optional routes
  if (!token) {
    return next();
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    req.user = await User.findById(decoded.id);
  } catch (error) {
    // Token is invalid, but that's okay for optional auth
    logger.warn("Optional auth - invalid token:", error.message);
  }

  next();
};

// Convenience middlewares for specific roles
const requireAdmin = authorize("Admin");
const requireManager = authorize("Manager", "Admin");
const requireStaff = authorize("Staff", "Manager", "Admin");

module.exports = {
  protect,
  authorize,
  optionalProtect,
  requireAdmin,
  requireManager,
  requireStaff,
};
