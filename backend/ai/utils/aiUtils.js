/**
 * AI System Utilities
 * Helper functions for AI system operations
 */

const dataLoader = require("../loaders/dataLoader");
const ragRetriever = require("../retrievers/ragRetriever");
const productAgent = require("../agents/productAgent");
const createLogger = require("../../utils/logger");
const logger = createLogger("AIUtils");

/**
 * Initialize the entire AI system
 * Called once on server startup
 */
async function initializeAISystem() {
  try {
    logger.info("[AI Utils] Initializing AI system...");

    // Load and index data
    await dataLoader.loadAllData();

    // Verify retriever is ready
    const metadata = dataLoader.getMetadata();
    logger.info(`[AI Utils] AI System initialized`);
    logger.info(`  - Documents indexed: ${metadata.documentCount}`);
    logger.info(`  - Index ready: ${metadata.ready}`);
    logger.info(`  - Last update: ${metadata.lastUpdate}`);

    return {
      success: true,
      message: "AI system initialized successfully",
      metadata,
    };
  } catch (error) {
    logger.error("[AI Utils] Initialization failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Format price for Vietnamese display
 * @param {number} price - Price in VND
 * @returns {string} Formatted price
 */
function formatPrice(price) {
  return Number(price).toLocaleString("vi-VN") + "₫";
}

/**
 * Format date for Vietnamese display
 * @param {Date} date - Date object
 * @returns {string} Formatted date
 */
function formatDate(date) {
  return new Date(date).toLocaleDateString("vi-VN");
}

/**
 * Extract product information for AI context
 * @param {Object} product - Product document
 * @returns {Object} Formatted product info
 */
function formatProductForContext(product) {
  return {
    name: product.name,
    price: formatPrice(product.price),
    description: product.description,
    category: product.category,
    stock: product.stock || 0,
    available: product.available !== false,
    rating: product.rating || "Not rated",
    ingredients: (product.ingredients || []).join(", "),
  };
}

/**
 * Extract promotion information for AI context
 * @param {Object} promotion - Promotion document
 * @returns {Object} Formatted promotion info
 */
function formatPromotionForContext(promotion) {
  return {
    code: promotion.code,
    description: promotion.description,
    discount: promotion.discountPercentage
      ? `${promotion.discountPercentage}% off`
      : formatPrice(promotion.discountAmount),
    validFrom: formatDate(promotion.startDate),
    expiresAt: formatDate(promotion.expiresAt),
    minimumOrder: promotion.minimumOrderValue
      ? formatPrice(promotion.minimumOrderValue)
      : "No minimum",
    active: promotion.active !== false,
  };
}

/**
 * Generate context summary for RAG
 * @param {Array} results - Retrieved results
 * @returns {string} Context summary
 */
function generateContextSummary(results) {
  if (!results || results.length === 0) {
    return "No relevant information found.";
  }

  let summary = `Found ${results.length} relevant result(s):\n\n`;

  results.forEach((result, index) => {
    summary += `${index + 1}. ${result.metadata?.name || "Item"} `;
    summary += `(Relevance: ${(result.score * 100).toFixed(0)}%)\n`;
    summary += `   ${result.content?.substring(0, 100)}...\n\n`;
  });

  return summary;
}

/**
 * Check if AI system is ready
 * @returns {Object} Readiness status
 */
function getAISystemStatus() {
  const indexReady = dataLoader.getIndex() !== null;
  const metadata = dataLoader.getMetadata();

  return {
    ready: indexReady,
    indexReady,
    documentsLoaded: metadata.documentCount,
    lastUpdate: metadata.lastUpdate,
    retrieverStats: ragRetriever.getStats(),
  };
}

/**
 * Get AI system health check
 * @returns {Object} Health status
 */
function getHealthCheck() {
  const status = getAISystemStatus();

  return {
    healthy: status.ready,
    components: {
      dataLoader: status.indexReady ? "operational" : "not ready",
      retriever: status.indexReady ? "operational" : "not ready",
      documentsLoaded: status.documentsLoaded > 0,
    },
    metrics: {
      documentCount: status.documentsLoaded,
      lastIndexUpdate: status.lastUpdate,
    },
  };
}

/**
 * Reset AI system (clear data)
 * Used for testing or maintenance
 */
function resetAISystem() {
  logger.info("[AI Utils] Resetting AI system...");
  productAgent.clearHistory();
  // Note: In production, be careful with this operation
  logger.info("[AI Utils] AI system reset complete");
}

/**
 * Get conversation stats
 * @returns {Object} Conversation statistics
 */
function getConversationStats() {
  const history = productAgent.getHistory();

  const stats = {
    totalMessages: history.length,
    userMessages: history.filter((m) => m.role === "user").length,
    assistantMessages: history.filter((m) => m.role === "assistant").length,
    toolCalls: history.filter((m) => m.role === "tool").length,
  };

  return stats;
}

/**
 * Validate query before processing
 * @param {string} query - User query
 * @returns {Object} Validation result
 */
function validateQuery(query) {
  const errors = [];

  if (!query || query.trim() === "") {
    errors.push("Query cannot be empty");
  }

  if (query.length > 5000) {
    errors.push("Query is too long (max 5000 characters)");
  }

  // Check for potentially harmful patterns
  if (query.includes("<script") || query.includes("javascript:")) {
    errors.push("Invalid query format");
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: query
      .trim()
      .substring(0, 5000)
      .replace(/<[^>]*>/g, ""),
  };
}

/**
 * Log AI operation for monitoring
 * @param {string} operation - Operation name
 * @param {Object} details - Operation details
 */
function logOperation(operation, details = {}) {
  const log = {
    timestamp: new Date().toISOString(),
    operation,
    ...details,
  };

  logger.info(`[AI Operation] ${operation}:`, JSON.stringify(details, null, 2));

  return log;
}

/**
 * Cache key generator for query responses
 * @param {string} query - User query
 * @param {string} type - Query type (chat, search, etc.)
 * @returns {string} Cache key
 */
function generateCacheKey(query, type = "chat") {
  const hash = require("crypto").createHash("md5").update(query).digest("hex");
  return `${type}_${hash}`;
}

/**
 * Retry logic for AI operations
 * @param {Function} fn - Function to retry
 * @param {number} maxAttempts - Maximum attempts
 * @param {number} delay - Delay between attempts in ms
 * @returns {Promise<any>} Function result
 */
async function retryOperation(fn, maxAttempts = 3, delay = 1000) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      logger.info(`[AI Utils] Attempt ${attempt}/${maxAttempts}`);
      return await fn();
    } catch (error) {
      lastError = error;
      logger.warn(`[AI Utils] Attempt ${attempt} failed: ${error.message}`);

      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

/**
 * Rate limit check
 * @param {string} userId - User ID
 * @param {number} maxRequests - Max requests per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Object} Rate limit status
 */
const requestCounts = new Map();

function checkRateLimit(userId, maxRequests = 10, windowMs = 60000) {
  const now = Date.now();
  const key = userId;

  if (!requestCounts.has(key)) {
    requestCounts.set(key, []);
  }

  const requests = requestCounts.get(key);

  // Remove old requests outside the window
  const validRequests = requests.filter((time) => now - time < windowMs);

  if (validRequests.length >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfter: Math.ceil((validRequests[0] + windowMs - now) / 1000),
    };
  }

  validRequests.push(now);
  requestCounts.set(key, validRequests);

  return {
    allowed: true,
    remaining: maxRequests - validRequests.length,
    retryAfter: 0,
  };
}

module.exports = {
  initializeAISystem,
  formatPrice,
  formatDate,
  formatProductForContext,
  formatPromotionForContext,
  generateContextSummary,
  getAISystemStatus,
  getHealthCheck,
  resetAISystem,
  getConversationStats,
  validateQuery,
  logOperation,
  generateCacheKey,
  retryOperation,
  checkRateLimit,
};
