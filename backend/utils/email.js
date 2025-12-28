async function sendPasswordResetEmail(email, token) {
  // Minimal stub — in production you'd integrate with an email provider
  const createLogger = require("./logger");
  const logger = createLogger("EmailUtils");
  logger.info(`Mock send password reset to ${email} — token: ${token}`);
  return true;
}

module.exports = { sendPasswordResetEmail };
