/**
 * Tool Intent Detector for Bang's Drinks AI
 * Detects user intent and maps to appropriate tools
 */

const intentPatterns = {
  // Promotion/Discount related
  check_promotions: [
    /phiếu giảm giá|mã giảm|khuyến mãi|discount|offer|coupon|giảm giá|chương trình/i,
    /có gì.*giảm|giảm.*nào|khuyến mãi.*gì|promotion.*nào/i,
  ],

  // Product search
  get_product_info: [
    /tìm đồ uống|tìm.*sản phẩm|sản phẩm nào|loại.*nào|có.*gì/i,
    /menu|danh sách|list.*product|tất cả.*sản phẩm/i,
  ],

  // Price check
  check_price: [
    /giá.*bao nhiêu|bao nhiêu tiền|giá cả|cost|price|giá sản phẩm/i,
    /đắt không|rẻ không|so sánh.*giá|bảng giá/i,
  ],

  // Recommendations
  recommend_drinks: [
    /gợi ý|recommendation|suggest|nên uống|nên chọn|tôi muốn|thích.*gì/i,
    /ngon|đặc biệt|yêu thích|prefer|recommend me|what.*should.*drink/i,
    /ngọt|đắng|nóng|lạnh|caffeine/i,
  ],

  // Availability
  check_availability: [
    /còn hàng|hết hàng|available|stock|in stock|out of stock/i,
    /có không|tồn tại|bán không|có bán/i,
  ],

  // Search by price
  search_by_price: [
    /dưới|dưới.*k|dưới.*đồng|under.*k|below|cheaper than/i,
    /từ.*đến.*k|trong khoảng.*k|giá từ.*đến/i,
    /giá rẻ|giá phải chăng|tiết kiệm|budget/i,
  ],
};

/**
 * Detect user intent from message
 * @param {string} message - User message
 * @returns {Object} { tool: string, confidence: number }
 */
function detectIntent(message) {
  if (!message) return { tool: null, confidence: 0 };

  const lowerMessage = message.toLowerCase();
  let maxConfidence = 0;
  let detectedTool = null;

  // Check each intent pattern
  for (const [tool, patterns] of Object.entries(intentPatterns)) {
    for (const pattern of patterns) {
      if (pattern.test(lowerMessage)) {
        maxConfidence = 1.0;
        detectedTool = tool;
        break; // Found exact match
      }
    }
    if (maxConfidence === 1.0) break;
  }

  return {
    tool: detectedTool,
    confidence: maxConfidence,
  };
}

/**
 * Check if user message requires a tool
 * @param {string} message - User message
 * @returns {boolean}
 */
function requiresTool(message) {
  const intent = detectIntent(message);
  return intent.confidence >= 0.7;
}

/**
 * Get tool arguments from user message
 * @param {string} message - User message
 * @param {string} tool - Tool name
 * @returns {Object} Tool arguments
 */
function extractToolArgs(message, tool) {
  const args = {};

  switch (tool) {
    case "check_promotions":
      // Extract discount type if mentioned
      if (/phần trăm|percent|%/.test(message)) {
        args.filterType = "percentage";
      }
      return args;

    case "get_product_info":
      // Extract product name/type
      const productMatch = message.match(/(?:tìm|về|cho|về)\s+([^?\.]+)/i);
      if (productMatch) {
        args.query = productMatch[1].trim();
      }
      return args;

    case "check_price":
      // Extract product if mentioned
      const priceMatch = message.match(/giá\s+(?:của\s+)?([^?\.]+)/i);
      if (priceMatch) {
        args.product = priceMatch[1].trim();
      }
      return args;

    case "recommend_drinks":
      // Extract preference keywords
      const preferences = [];
      if (/ngọt|sweet|sugar/.test(message)) preferences.push("sweet");
      if (/đắng|bitter|strong/.test(message)) preferences.push("bitter");
      if (/nóng|hot|warm/.test(message)) preferences.push("hot");
      if (/lạnh|cold|iced|ice/.test(message)) preferences.push("cold");
      if (/caffeine|cà phê/.test(message)) preferences.push("caffeinated");
      if (preferences.length > 0) {
        args.preferences = preferences;
      }
      return args;

    case "check_availability":
      // Extract product name
      const availMatch = message.match(/(?:còn hàng|hết hàng)\s+([^?\.]+)/i);
      if (availMatch) {
        args.product = availMatch[1].trim();
      }
      return args;

    case "search_by_price":
      // Extract price from message
      let maxPrice = 100000; // default 100k
      const pricePatterns = [
        /dưới\s*(\d+)\s*k/i,
        /dưới\s*(\d+)[\.,]?(\d{3})?/i,
        /under\s*(\d+)k/i,
      ];
      
      for (const pattern of pricePatterns) {
        const match = message.match(pattern);
        if (match) {
          maxPrice = Math.floor(parseInt(match[1]) * 1000);
          break;
        }
      }
      
      args.max_price = maxPrice;
      args.min_price = 0;
      return args;

    default:
      return args;
  }
}

module.exports = {
  detectIntent,
  requiresTool,
  extractToolArgs,
  intentPatterns,
};
