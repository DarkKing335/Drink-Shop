/**
 * MoMo Payment Configuration
 * Centralized configuration for MoMo payment gateway
 * Validates credentials on startup
 */

function getMomoConfig() {
  // Validate all required environment variables
  const config = {
    partnerCode: process.env.MOMO_PARTNER_CODE,
    accessKey: process.env.MOMO_ACCESS_KEY,
    secretKey: process.env.MOMO_SECRET_KEY,
    apiUrl:
      process.env.MOMO_API_URL ||
      "https://test-payment.momo.vn/v2/gateway/api/create",
    queryUrl:
      process.env.MOMO_QUERY_URL ||
      "https://test-payment.momo.vn/v2/gateway/api/query",
    timeout: parseInt(process.env.MOMO_TIMEOUT, 10) || 30000,
  };

  // Check for required fields
  const required = ["partnerCode", "accessKey", "secretKey"];
  const missing = required.filter((key) => !config[key]);

  if (missing.length > 0) {
    const message =
      `MoMo payment configuration incomplete. ` +
      `Missing: ${missing.map((k) => `MOMO_${k.toUpperCase()}`).join(", ")}. ` +
      `Please set these environment variables before starting the server.`;
    throw new Error(message);
  }

  return config;
}

/**
 * Validate MoMo configuration at startup
 * Call this in server.js after environment is loaded
 */
function validateMomoConfig() {
  try {
    getMomoConfig();
    const createLogger = require("../utils/logger");
    const logger = createLogger("MoMo");
    logger.info("[MoMo] Configuration validated successfully");
    return true;
  } catch (error) {
    const createLogger = require("../utils/logger");
    const logger = createLogger("MoMo");
    logger.error("[MoMo] Configuration validation failed:", error.message);
    throw error;
  }
}

module.exports = {
  getMomoConfig,
  validateMomoConfig,
};
