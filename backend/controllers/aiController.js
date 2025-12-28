/**
 * AI Controller
 * Handles all AI-related endpoints and business logic
 */

const aiServiceProvider = require("../ai/services/aiServiceProvider");
const productAgent = require("../ai/agents/productAgent");
const dataLoader = require("../ai/loaders/dataLoader");
const ragRetriever = require("../ai/retrievers/ragRetriever");
const intentDetector = require("../ai/utils/intentDetector");
const toolExecutor = require("../ai/utils/toolExecutor");
const createLogger = require("../utils/logger");
const logger = createLogger("AIController");

// Store conversations in memory (in production, use database)
const conversations = new Map();
// Store customer preferences (userId -> preferences)
const customerProfiles = new Map();

/**
 * Extract and learn customer preferences from conversation
 * @param {string} message - User message
 * @param {string} userId - User ID
 */
function updateCustomerPreferences(message, userId) {
  if (!userId) return;

  const profile = customerProfiles.get(userId) || {
    preferences: [],
    history: [],
    interactions: 0,
  };

  // Extract product interests from message
  const productKeywords = [
    "coffee",
    "tea",
    "smoothie",
    "latte",
    "cappuccino",
    "espresso",
    "milkshake",
    "blended",
    "iced",
    "hot",
  ];
  productKeywords.forEach((keyword) => {
    if (
      message.toLowerCase().includes(keyword) &&
      !profile.preferences.includes(keyword)
    ) {
      profile.preferences.push(keyword);
    }
  });

  // Learn sweetness preferences
  if (message.toLowerCase().includes("sweet")) {
    if (!profile.preferences.includes("sweet"))
      profile.preferences.push("sweet");
  }
  if (message.toLowerCase().includes("bitter")) {
    if (!profile.preferences.includes("strong"))
      profile.preferences.push("strong");
  }

  // Store message in history
  profile.history.push({
    message: message.substring(0, 100),
    timestamp: new Date(),
  });

  profile.interactions++;

  customerProfiles.set(userId, profile);
}

/**
 * Get customer context for personalized responses
 * @param {string} userId - User ID
 * @returns {Object} Customer context
 */
function getCustomerContext(userId) {
  if (!userId) return {};

  const profile = customerProfiles.get(userId);
  if (!profile) return {};

  return {
    preferences:
      profile.preferences.length > 0
        ? `likes: ${profile.preferences.join(", ")}`
        : "",
    history:
      profile.history.length > 0
        ? profile.history
            .slice(-3)
            .map((h) => h.message)
            .join(", ")
        : "",
    loyalCustomer: profile.interactions > 5,
    interactionCount: profile.interactions,
  };
}

/**
 * POST /api/ai/chat-smart
 * Smart chat with automatic tool detection and invocation (Vietnamese-friendly)
 */
exports.chatSmart = async (req, res) => {
  try {
    const { message, conversationId, userId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ message: "Message is required" });
    }

    // Detect user intent and map to tool if needed
    const intent = intentDetector.detectIntent(message);
    const requiresTool = intent.confidence >= 0.7;

    // Learn from this interaction
    updateCustomerPreferences(message, userId);
    const customerContext = getCustomerContext(userId);

    // Get or create conversation
    let conversation = conversations.get(conversationId) || [];

    // Add user message to history
    conversation.push({
      role: "user",
      content: message,
    });

    let response;
    let toolData = null;
    let toolInvoked = false;

    if (requiresTool && intent.tool) {
      // Extract tool arguments
      const toolArgs = intentDetector.extractToolArgs(message, intent.tool);

      // Execute the tool
      const toolResult = await toolExecutor.executeTool(intent.tool, toolArgs);

      if (toolResult.success) {
        toolInvoked = true;
        toolData = {
          tool: intent.tool,
          arguments: toolArgs,
          result: toolResult.data,
          formatted: toolResult.formatted_message,
        };

        // Build response with tool result
        response = `Để tôi kiểm tra...

${toolResult.formatted_message}

Có thêm điều gì tôi có thể giúp bạn không? 😊`;
      } else {
        // Tool execution failed, fall back to chat
        response = await aiServiceProvider.chat(
          message,
          conversation,
          customerContext
        );
      }
    } else {
      // No tool needed, use regular chat
      try {
        response = await aiServiceProvider.chat(
          message,
          conversation,
          customerContext
        );
      } catch (error) {
        // Gemini API not available, return friendly fallback
        logger.warn('[ChatBot] AI service unavailable, using fallback');
        response = `Xin lỗi, tôi chưa thể trả lời câu hỏi này lúc này. 

Tuy nhiên, tôi có thể giúp bạn:
• Tìm kiếm sản phẩm 🔍
• Kiểm tra khuyến mãi 🎁
• Xem chi tiết đồ uống 🧋

Hãy thử hỏi về sản phẩm hoặc khuyến mãi nhé!`;
      }
    }

    // Add response to history
    conversation.push({
      role: "assistant",
      content: response,
    });

    // Store updated conversation
    const newConversationId = conversationId || `conv_${Date.now()}`;
    conversations.set(newConversationId, conversation);

    res.json({
      success: true,
      conversationId: newConversationId,
      message: response,
      history: conversation,
      customerContext: customerContext,
      tool: toolInvoked
        ? {
            name: intent.tool,
            invoked: true,
            data: toolData,
          }
        : null,
    });
  } catch (error) {
    logger.error("Smart chat error", { error: error.message });
    res.status(500).json({
      success: false,
      message: "Error processing chat request",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/tool-execute
 * Directly execute a tool and get formatted result
 */
exports.executeTool = async (req, res) => {
  try {
    const { tool, arguments: args } = req.body;

    if (!tool) {
      return res.status(400).json({ message: "Tool name is required" });
    }

    const result = await toolExecutor.executeTool(tool, args || {});

    res.json({
      success: result.success,
      tool,
      result: result,
    });
  } catch (error) {
    logger.error("Tool execution error", { error: error.message });
    res.status(500).json({
      success: false,
      message: "Error executing tool",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/chat
 * Simple chat without agent tool use with customer learning
 */
exports.chat = async (req, res) => {
  try {
    const { message, conversationId, userId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ message: "Message is required" });
    }

    if (!aiServiceProvider.isConfigured()) {
      return res.status(503).json({
        message:
          "AI service is not configured. Please set API key environment variables.",
      });
    }

    // Learn from this interaction
    updateCustomerPreferences(message, userId);
    const customerContext = getCustomerContext(userId);

    // Get or create conversation
    let conversation = conversations.get(conversationId) || [];

    // Add user message to history
    productAgent.addToHistory("user", message);
    conversation.push({
      role: "user",
      content: message,
    });

    // Get AI response with customer context
    const response = await aiServiceProvider.chat(
      message,
      conversation,
      customerContext
    );

    // Add assistant response to history
    productAgent.addToHistory("assistant", response);
    conversation.push({
      role: "assistant",
      content: response,
    });

    // Store updated conversation
    const newConversationId = conversationId || `conv_${Date.now()}`;
    conversations.set(newConversationId, conversation);

    res.json({
      success: true,
      conversationId: newConversationId,
      message: response,
      history: conversation,
      customerContext: customerContext,
    });
  } catch (error) {
    logger.error("AI chat error", { error: error.message });
    res.status(500).json({
      success: false,
      message: "Error processing chat request",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/chat-agent
 * Chat with agent reasoning and tool use
 */
exports.chatWithAgent = async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ message: "Message is required" });
    }

    if (!aiServiceProvider.isConfigured()) {
      return res.status(503).json({
        message:
          "AI service is not configured. Please set API key environment variables.",
      });
    }

    // Get or create conversation
    let conversation = conversations.get(conversationId) || [];

    // Add user message
    productAgent.addToHistory("user", message);
    conversation.push({
      role: "user",
      content: message,
    });

    // Get AI response with agent reasoning
    const agentResponse = await aiServiceProvider.chatWithAgent(
      message,
      conversation
    );

    // Add to history
    productAgent.addToHistory("assistant", agentResponse.response);
    conversation.push({
      role: "assistant",
      content: agentResponse.response,
    });

    // Store updated conversation
    const newConversationId = conversationId || `conv_${Date.now()}`;
    conversations.set(newConversationId, conversation);

    res.json({
      success: true,
      conversationId: newConversationId,
      message: agentResponse.response,
      toolsUsed: agentResponse.toolsUsed,
      toolResults: agentResponse.toolResults,
      reasoning: agentResponse.reasoning,
      history: conversation,
    });
  } catch (error) {
    logger.error("[Controller] Agent chat error:", error);
    res.status(500).json({
      success: false,
      message: "Error processing agent chat request",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/initialize
 * Initialize AI system
 */
exports.initialize = async (req, res) => {
  try {
    logger.info("[Controller] Initializing AI system...");

    // Load data and build indexes
    await dataLoader.loadAllData();

    res.json({
      success: true,
      message: "AI system initialized successfully",
      metadata: dataLoader.getMetadata(),
    });
  } catch (error) {
    logger.error("[Controller] Initialization error:", error);
    res.status(500).json({
      success: false,
      message: "Error initializing AI system",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/refresh-index
 * Refresh vector index
 */
exports.refreshIndex = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    logger.info("[Controller] Refreshing AI index...");

    await dataLoader.refreshIndex();

    res.json({
      success: true,
      message: "Index refreshed successfully",
      metadata: dataLoader.getMetadata(),
    });
  } catch (error) {
    logger.error("[Controller] Refresh error:", error);
    res.status(500).json({
      success: false,
      message: "Error refreshing index",
      error: error.message,
    });
  }
};

/**
 * GET /api/ai/status
 * Get AI system status
 */
exports.getStatus = async (req, res) => {
  try {
    res.json({
      success: true,
      status: {
        llmConfigured: aiServiceProvider.isConfigured(),
        indexReady: dataLoader.getIndex() !== null,
        conversationsActive: conversations.size,
        indexMetadata: dataLoader.getMetadata(),
        ragStats: ragRetriever.getStats(),
      },
    });
  } catch (error) {
    logger.error("[Controller] Status error:", error);
    res.status(500).json({
      success: false,
      message: "Error getting status",
      error: error.message,
    });
  }
};

/**
 * GET /api/ai/tools
 * Get available agent tools
 */
exports.getTools = async (req, res) => {
  try {
    const tools = productAgent.getTools();
    res.json({
      success: true,
      tools,
      count: tools.length,
    });
  } catch (error) {
    logger.error("[Controller] Tools error:", error);
    res.status(500).json({
      success: false,
      message: "Error getting tools",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/recommend
 * Get product recommendations
 */
exports.getRecommendations = async (req, res) => {
  try {
    const { preference } = req.body;

    if (!preference || preference.trim() === "") {
      return res.status(400).json({ message: "Preference is required" });
    }

    if (!aiServiceProvider.isConfigured()) {
      return res.status(503).json({
        message: "AI service is not configured",
      });
    }

    const recommendations = await aiServiceProvider.generateRecommendations(
      preference
    );

    res.json({
      success: true,
      preferences: preference,
      recommendations,
    });
  } catch (error) {
    logger.error("[Controller] Recommendations error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating recommendations",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/summarize
 * Get product summary
 */
exports.summarizeProduct = async (req, res) => {
  try {
    const { productName } = req.body;

    if (!productName || productName.trim() === "") {
      return res.status(400).json({ message: "Product name is required" });
    }

    if (!aiServiceProvider.isConfigured()) {
      return res.status(503).json({
        message: "AI service is not configured",
      });
    }

    const summary = await aiServiceProvider.summarizeProduct(productName);

    res.json({
      success: true,
      productName,
      summary,
    });
  } catch (error) {
    logger.error("[Controller] Summarize error:", error);
    res.status(500).json({
      success: false,
      message: "Error summarizing product",
      error: error.message,
    });
  }
};

/**
 * GET /api/ai/config
 * Get AI configuration (admin only)
 */
exports.getConfig = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const config = aiServiceProvider.getConfig();
    res.json({
      success: true,
      config,
    });
  } catch (error) {
    logger.error("[Controller] Config error:", error);
    res.status(500).json({
      success: false,
      message: "Error getting configuration",
      error: error.message,
    });
  }
};

/**
 * PUT /api/ai/config
 * Update AI configuration (admin only)
 */
exports.updateConfig = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { model, maxTokens, temperature } = req.body;

    // ENHANCEMENT: Validate configuration parameters
    if (maxTokens !== undefined) {
      const tokens = Number(maxTokens);
      if (isNaN(tokens) || tokens < 1 || tokens > 100000) {
        return res.status(400).json({
          success: false,
          message: "maxTokens must be between 1 and 100000",
        });
      }
    }

    if (temperature !== undefined) {
      const temp = Number(temperature);
      if (isNaN(temp) || temp < 0 || temp > 2) {
        return res.status(400).json({
          success: false,
          message: "temperature must be between 0 and 2",
        });
      }
    }

    const config = {};
    if (model) config.model = model;
    if (maxTokens !== undefined) config.maxTokens = Number(maxTokens);
    if (temperature !== undefined) config.temperature = Number(temperature);

    aiServiceProvider.setConfig(config);

    logger.info("AI config updated", { admin: req.user.email, config });

    res.json({
      success: true,
      message: "Configuration updated successfully",
      config: aiServiceProvider.getConfig(),
    });
  } catch (error) {
    logger.error("[Controller] Config update error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating configuration",
      error: error.message,
    });
  }
};

/**
 * Clear conversation history (internal use)
 */
exports.clearConversations = () => {
  conversations.clear();
};

/**
 * Get conversation by ID (internal use)
 */
exports.getConversation = (conversationId) => {
  return conversations.get(conversationId);
};

/**
 * GET /api/ai/providers
 * Get available AI providers and their status
 */
exports.getProviders = async (req, res) => {
  try {
    const providerInfo = aiServiceProvider.getProviderInfo();

    res.json({
      success: true,
      ...providerInfo,
    });
  } catch (error) {
    logger.error("[Controller] Providers error:", error);
    res.status(500).json({
      success: false,
      message: "Error getting providers information",
      error: error.message,
    });
  }
};

/**
 * PUT /api/ai/provider
 * Switch to a different AI provider (admin only)
 */
exports.switchProvider = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { provider } = req.body;

    const validProviders = aiServiceProvider.listProviders();
    if (!provider || !validProviders.includes(provider)) {
      return res.status(400).json({
        message: `Invalid provider. Valid options: ${validProviders.join(
          ", "
        )}`,
      });
    }

    aiServiceProvider.setConfig({ provider });

    res.json({
      success: true,
      message: `Switched to ${provider} provider successfully`,
      activeProvider: aiServiceProvider.getProviderInfo().active,
      config: aiServiceProvider.getConfig(),
    });
  } catch (error) {
    logger.error("[Controller] Provider switch error:", error);
    res.status(500).json({
      success: false,
      message: "Error switching provider",
      error: error.message,
    });
  }
};

/**
 * GET /api/ai/customer-profile/:userId
 * Get customer profile and learned preferences
 */
exports.getCustomerProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const profile = customerProfiles.get(userId) || {
      preferences: [],
      history: [],
      interactions: 0,
    };

    res.json({
      success: true,
      userId,
      profile: {
        preferences: profile.preferences,
        recentHistory: profile.history.slice(-5),
        totalInteractions: profile.interactions,
        loyalCustomer: profile.interactions > 5,
        lastUpdated: profile.history[profile.history.length - 1]?.timestamp,
      },
    });
  } catch (error) {
    logger.error("[Controller] Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving customer profile",
      error: error.message,
    });
  }
};

/**
 * POST /api/ai/recommendations
 * Get personalized product recommendations based on customer context
 */
exports.getRecommendations = async (req, res) => {
  try {
    const { userId, preferenceDescription } = req.body;

    if (!preferenceDescription) {
      return res
        .status(400)
        .json({ message: "Preference description is required" });
    }

    const customerContext = getCustomerContext(userId);

    // Generate recommendations using AI
    const recommendationsText = await aiServiceProvider.generateRecommendations(
      preferenceDescription,
      customerContext
    );

    res.json({
      success: true,
      recommendations: recommendationsText,
      customerContext,
    });
  } catch (error) {
    logger.error("[Controller] Recommendations error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating recommendations",
      error: error.message,
    });
  }
};

/**
 * GET /api/ai/products-knowledge
 * Get AI's knowledge of all products and categories
 */
exports.getProductsKnowledge = async (req, res) => {
  try {
    const productsContext = await ragRetriever.retrieveProductsByName("");
    const promotionsContext = await ragRetriever.retrievePromotions();

    const knowledge = {
      products:
        productsContext.products?.map((p) => ({
          name: p.metadata.name,
          price: p.metadata.price,
          category: p.metadata.category,
          available: p.metadata.available,
        })) || [],
      promotions:
        promotionsContext.promotions?.map((p) => ({
          code: p.metadata.code,
          discount: p.metadata.discount,
          type: p.metadata.discountType,
          active: p.metadata.active,
        })) || [],
    };

    res.json({
      success: true,
      knowledge,
      lastUpdated: new Date(),
    });
  } catch (error) {
    logger.error("[Controller] Knowledge error:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving AI knowledge",
      error: error.message,
    });
  }
};

/**
 * Clear customer profiles (admin only)
 */
exports.clearProfiles = () => {
  customerProfiles.clear();
};

/**
 * Get customer profiles (internal use)
 */
exports.getProfiles = () => {
  return customerProfiles;
};
