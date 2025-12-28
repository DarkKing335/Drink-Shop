const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Ensure upload directory exists
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/**
 * Validate file path is within allowed directory
 * Prevents path traversal attacks like ../../../etc/passwd
 */
function validateUploadPath(filePath) {
  const normalizedPath = path.normalize(filePath);
  const resolvedPath = path.resolve(uploadsDir, normalizedPath);
  const uploadsAbsolute = path.resolve(uploadsDir);

  // Check if resolved path is within uploads directory
  if (!resolvedPath.startsWith(uploadsAbsolute)) {
    throw new Error("Invalid file path - path traversal attempt detected");
  }

  return resolvedPath;
}

/**
 * Generate secure random filename
 * Prevents conflicts and removes user control over filenames
 */
function generateSecureFilename(originalFilename) {
  const ext = path.extname(originalFilename).toLowerCase();
  const randomName = crypto.randomBytes(16).toString("hex");
  return `${randomName}${ext}`;
}

/**
 * Validate file extension
 * Whitelist approach - only allow safe extensions
 */
const ALLOWED_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function isAllowedMimeType(mimetype) {
  return ALLOWED_EXTENSIONS.hasOwnProperty(mimetype);
}

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    try {
      validateUploadPath(uploadsDir);
      cb(null, uploadsDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: function (req, file, cb) {
    try {
      // Generate secure filename (not user-provided)
      const secureFilename = generateSecureFilename(
        file.originalFilename || file.originalname
      );
      cb(null, secureFilename);
    } catch (error) {
      cb(error);
    }
  },
});

// File filter with strict validation
const fileFilter = (req, file, cb) => {
  // Check MIME type
  if (!isAllowedMimeType(file.mimetype)) {
    return cb(
      new Error(
        `Invalid file type: ${file.mimetype}. Allowed types: ${Object.keys(
          ALLOWED_EXTENSIONS
        ).join(", ")}`
      )
    );
  }

  // Check extension
  const ext = path
    .extname(file.originalFilename || file.originalname)
    .toLowerCase();
  if (!Object.values(ALLOWED_EXTENSIONS).includes(ext)) {
    return cb(
      new Error(
        `Invalid file extension: ${ext}. Allowed: ${Object.values(
          ALLOWED_EXTENSIONS
        ).join(", ")}`
      )
    );
  }

  cb(null, true);
};

// Upload middleware with enhanced security limits
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 1, // Single file only
  },
});

// Error handling middleware for multer errors
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // Multer-specific errors
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: `File too large. Maximum size is ${
          (Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024) / (1024 * 1024)
        }MB`,
      });
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files. Only 1 file allowed per request",
      });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: "Unexpected field in upload",
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }

  // Other errors (like file type rejection)
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next();
};

module.exports = upload;
module.exports.handleUploadError = handleUploadError;
