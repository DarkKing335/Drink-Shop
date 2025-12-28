/**
 * Bang's Drinks AI - Conversational AI Configuration
 * Supports both smart tool-based and free-form conversation
 */

module.exports = {
  // System personality
  personality: {
    name: "Bang's Drinks AI Assistant",
    greeting:
      "Chào bạn! 👋 Tôi là trợ lý AI của Bang's Drinks. Tôi có thể giúp bạn tìm kiếm các đồ uống ngon, kiểm tra giá, xem các chương trình khuyến mãi, và gợi ý sản phẩm phù hợp với bạn. Hôm nay bạn muốn uống gì? ☕🧋",
    tone: "friendly, helpful, product-oriented, Vietnamese-native",
    language: "Vietnamese with emoji support",
  },

  // Tool configuration
  tools: {
    available: [
      {
        name: "check_promotions",
        description: "Check active promotions and discount codes",
        vietnamese: "Kiểm tra các chương trình khuyến mãi",
        triggers: ["phiếu giảm giá", "mã giảm", "khuyến mãi", "discount"],
      },
      {
        name: "get_product_info",
        description: "Get product information and menu",
        vietnamese: "Tìm thông tin sản phẩm",
        triggers: ["tìm đồ uống", "sản phẩm nào", "menu"],
      },
      {
        name: "check_price",
        description: "Check product prices",
        vietnamese: "Kiểm tra giá sản phẩm",
        triggers: ["giá bao nhiêu", "giá cả", "bảng giá"],
      },
      {
        name: "recommend_drinks",
        description: "Get personalized drink recommendations",
        vietnamese: "Gợi ý đồ uống",
        triggers: ["gợi ý", "nên uống", "recommend", "ngọt", "đắng"],
      },
      {
        name: "check_availability",
        description: "Check if product is in stock",
        vietnamese: "Kiểm tra còn hàng",
        triggers: ["còn hàng", "hết hàng", "available"],
      },
    ],
  },

  // API endpoints
  endpoints: {
    chat: "/api/ai/chat",
    chatSmart: "/api/ai/chat-smart", // NEW - Recommended for production
    chatAgent: "/api/ai/chat-agent",
    toolExecute: "/api/ai/tool-execute", // NEW - Direct tool execution
    profile: "/api/ai/customer-profile",
    recommendations: "/api/ai/recommendations",
    productsKnowledge: "/api/ai/products-knowledge",
  },

  // Conversation settings
  conversation: {
    maxHistory: 50,
    sessionTimeout: 3600000, // 1 hour in milliseconds
    persistToDatabase: false, // TODO: Enable for production
  },

  // Response formatting
  formatting: {
    priceFormat: "vi-VN", // Vietnamese locale for prices
    currencySymbol: "₫",
    timeZone: "Asia/Ho_Chi_Minh",
    decimalPlaces: 2,
  },

  // Example tool invocations for frontend
  examples: {
    toolInvocation: {
      format: `{
  "tool": "check_promotions",
  "arguments": {},
  "result": {
    "promotions": [
      {
        "code": "WELCOME20",
        "discount": 20,
        "type": "percentage"
      }
    ]
  }
}`,
      description:
        "Tool invocations are returned in response with 'tool' field set",
    },

    userMessages: [
      "Cho tôi xem phiếu giảm giá", // → check_promotions
      "Tìm đồ uống", // → get_product_info
      "Sản phẩm nào đang giảm giá?", // → check_promotions + get_product_info
      "Còn hàng không?", // → check_availability
      "Gợi ý cho tôi đồ uống ngọt", // → recommend_drinks
      "Kiểm tra giá sản phẩm", // → check_price
      "Danh sách các phiếu giảm giá", // → check_promotions
    ],
  },
};
