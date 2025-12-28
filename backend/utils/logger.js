const pino = require("pino");

/**
 * createLogger(name)
 * Returns a logger with the same minimal interface used across the codebase.
 * In development (NODE_ENV !== 'production') it uses pino-pretty-friendly output.
 */
function createLogger(name = "app") {
  // Base pino options
  const baseOpts = {
    name,
    level:
      process.env.LOG_LEVEL ||
      (process.env.NODE_ENV === "production" ? "info" : "debug"),
    timestamp: pino.stdTimeFunctions.isoTime,
  };

  // Create pino destination: for dev use pino-pretty if available
  let logger;
  try {
    if (process.env.NODE_ENV !== "production") {
      // Try to load pino-pretty transport if installed
      try {
        const pretty = require("pino-pretty");
        const transport = pino.transport({
          target: "pino-pretty",
          options: {
            colorize: true,
            singleLine: false,
            levelFirst: true,
          },
        });
        logger = pino(baseOpts, transport);
      } catch (e) {
        // pino-pretty not available, fallback to plain pino to stdout
        logger = pino(baseOpts);
      }
    } else {
      // Production: plain pino for structured JSON logs
      logger = pino(baseOpts);
    }
  } catch (err) {
    // As a last resort, provide a console-backed shim to avoid crashes
    return {
      info: (...args) => console.log("[INFO]", ...args),
      warn: (...args) => console.warn("[WARN]", ...args),
      error: (...args) => console.error("[ERROR]", ...args),
      debug: (...args) => console.debug("[DEBUG]", ...args),
    };
  }

  // Return a small wrapper exposing common methods used in the codebase
  return {
    info: (...args) => logger.info(...args),
    warn: (...args) => logger.warn(...args),
    error: (...args) => logger.error(...args),
    debug: (...args) => logger.debug(...args),
    child: (props) => {
      const childLogger = logger.child(props || {});
      return {
        info: (...a) => childLogger.info(...a),
        warn: (...a) => childLogger.warn(...a),
        error: (...a) => childLogger.error(...a),
        debug: (...a) => childLogger.debug(...a),
      };
    },
  };
}

module.exports = createLogger;
