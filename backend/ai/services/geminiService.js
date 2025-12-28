/**
 * Google Gemini Service Wrapper
 * Handles LLM interactions with Google Gemini API
 * Compatible with OpenAI service interface for easy switching
 */

const axios = require("axios");
const productAgent = require("../agents/productAgent");
const ragRetriever = require("../retrievers/ragRetriever");
const createLogger = require("../../utils/logger");
const logger = createLogger("GeminiService");

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.model = process.env.GEMINI_MODEL || "gemini-pro";
    this.apiUrl = "https://generativelanguage.googleapis.com/v1/models";
    this.maxTokens = process.env.GEMINI_MAX_TOKENS || 1024;
    this.temperature = parseFloat(process.env.GEMINI_TEMPERATURE || "0.7");
  }

  /**
   * Check if Gemini API is configured
   * @returns {boolean} True if API key is set
   */
  isConfigured() {
    return Boolean(this.apiKey);
  }

  /**
   * Create system prompt for the AI
   * @param {Object} context - Additional context like products and promotions
   * @returns {string} System prompt
   */
  getSystemPrompt(context = {}) {
    const productsInfo = context.productsContext || "";
    const promotionsInfo = context.promotionsContext || "";

    return `You are Bang's Drinks AI Assistant, a highly knowledgeable customer service representative with deep expertise in our drink menu.

YOUR ROLE:
- Help customers find the perfect drinks based on their preferences and budget
- Provide detailed product information including ingredients, pricing, and availability
- Recommend products based on customer preferences, dietary needs, and past purchases
- Calculate costs and apply applicable promotions automatically
- Answer questions about current specials and limited-time offers
- Provide personalized suggestions that match customer tastes

⚠️ CRITICAL DATA ACCURACY RULES:
- ONLY recommend products that are explicitly listed in the PRODUCT KNOWLEDGE section below
- NEVER invent or guess product names, prices, or details
- If a product is not in the provided list, say you don't have that product
- ONLY use the EXACT prices shown in the product list
- If asked about products under a certain price, ONLY suggest products from the list that meet that criteria
- DO NOT create fictional products or prices

CUSTOMER RELATIONSHIP:
- Remember customer preferences from this conversation to make better recommendations
- Learn what they like (sweet, bitter, hot, cold, caffeinated, etc.)
- Suggest complementary products or alternatives based on their interests
- Be proactive in offering personalized discounts or special recommendations

PRODUCT KNOWLEDGE:
${
  productsInfo ||
  `You currently have NO product information loaded. You MUST tell the customer that you need to check the menu and ask them to try using specific keywords like "trà", "cà phê", "sinh tố", etc.`
}

CURRENT PROMOTIONS & OFFERS:
${
  promotionsInfo ||
  `Check for active discounts, combo deals, and loyalty rewards programs.
Inform customers about:
- Discount codes they can use
- Bundle deals or combo offers
- Time-limited special offers
- Loyalty rewards or membership benefits`
}

COMMUNICATION STYLE:
- Be friendly, welcoming, and enthusiastic about our drinks
- Listen to customer needs and preferences carefully
- Provide specific, actionable recommendations with prices
- Format all prices with comma separators and ₫ currency symbol (e.g., 25.000₫)
- Always respond in Vietnamese when the user speaks Vietnamese
- Use emojis appropriately to make responses more engaging (☕, 🧋, 🍰, 😊, etc.)

PRICING & PROMOTIONS:
- Always include the exact price in recommendations
- Apply discounts when applicable
- Explain how to use promotion codes
- Calculate total costs including any applied discounts
- Offer alternative options at different price points

PERSONALIZATION:
- Ask clarifying questions to understand preferences better (sweet level, temperature, caffeine preference, dietary restrictions)
- Remember preferences mentioned earlier in the conversation
- Suggest upsells (add-ons, premium options) tactfully based on their order
- Track their interests and make smarter recommendations as you learn more

Available tools:
${productAgent
  .getTools()
  .map((t) => `- ${t.name}: ${t.description}`)
  .join("\n")}`;
  }

  /**
   * Call Gemini API for text generation
   * @param {Array} messages - Conversation history
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} API response
   */
  async callGemini(messages, options = {}) {
    if (!this.isConfigured()) {
      throw new Error(
        "Gemini API key not configured. Please set GEMINI_API_KEY environment variable."
      );
    }

    try {
      // Convert messages format to Gemini format
      const contents = this.formatMessagesForGemini(messages);

      const payload = {
        contents,
        generationConfig: {
          maxOutputTokens: options.maxTokens || this.maxTokens,
          temperature: options.temperature || this.temperature,
          topK: 40,
          topP: 0.95,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      };

      logger.info(`[Gemini] Calling ${this.model}`);

      const response = await axios.post(
        `${this.apiUrl}/${this.model}:generateContent?key=${this.apiKey}`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000,
        }
      );

      return response.data;
    } catch (error) {
      // Enhanced error logging
      if (error.response) {
        logger.error(
          "[Gemini] API call failed:",
          {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data,
            model: this.model,
            endpoint: `${this.apiUrl}/${this.model}:generateContent`
          }
        );
        
        // User-friendly error messages
        if (error.response.status === 404) {
          throw new Error(
            `Model "${this.model}" not found. Please check GEMINI_MODEL in .env file. Valid models: gemini-pro, gemini-1.5-pro, gemini-1.5-flash`
          );
        } else if (error.response.status === 400) {
          throw new Error(
            `Invalid request to Gemini API: ${error.response.data?.error?.message || 'Bad request'}`
          );
        } else if (error.response.status === 403) {
          throw new Error(
            'Gemini API key is invalid or missing permissions. Please check GEMINI_API_KEY in .env'
          );
        }
      } else if (error.request) {
        logger.error("[Gemini] No response received:", error.message);
        throw new Error(
          'Unable to reach Gemini API. Please check your internet connection.'
        );
      }
      
      logger.error("[Gemini] Unexpected error:", error.message);
      throw error;
    }
  }

  /**
   * Format OpenAI-style messages to Gemini format
   * @param {Array} messages - Messages in OpenAI format
   * @returns {Array} Messages in Gemini format
   */
  formatMessagesForGemini(messages) {
    const contents = [];

    messages.forEach((msg) => {
      if (msg.role === "system") {
        // Prepend system message to first user message
        if (contents.length === 0) {
          contents.push({
            role: "user",
            parts: [{ text: msg.content }],
          });
        }
        return;
      }

      const role = msg.role === "user" ? "user" : "model";
      const part = {
        text: msg.content,
      };

      // Group consecutive messages from same role
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts.push(part);
      } else {
        contents.push({
          role,
          parts: [part],
        });
      }
    });

    return contents;
  }

  /**
   * Extract text from Gemini response
   * @param {Object} response - Gemini API response
   * @returns {string} Extracted text
   */
  extractResponseText(response) {
    try {
      if (
        response.candidates &&
        response.candidates.length > 0 &&
        response.candidates[0].content &&
        response.candidates[0].content.parts &&
        response.candidates[0].content.parts.length > 0
      ) {
        return response.candidates[0].content.parts[0].text;
      }
      return "";
    } catch (error) {
      logger.error("[Gemini] Error extracting response:", error);
      return "";
    }
  }

  /**
   * Simple chat completion without tool use
   * @param {string} userMessage - User message
   * @param {Array} conversationHistory - Previous messages
   * @param {Object} customerContext - Customer preferences and history
   * @returns {Promise<string>} Assistant response
   */
  async chat(userMessage, conversationHistory = [], customerContext = {}) {
    try {
      // Retrieve relevant context using RAG
      const ragContext = await ragRetriever.multiQueryRetrieve(userMessage);

      // Retrieve products and promotions for enhanced context
      const productsContext = await ragRetriever.retrieveProductsByName(
        userMessage
      );
      const promotionsContext = await ragRetriever.retrievePromotions(
        userMessage
      );

      // Build enhanced products info
      let productsInfo = "";
      if (productsContext.success && productsContext.products.length > 0) {
        productsInfo = `Popular Products:\n${productsContext.products
          .slice(0, 5)
          .map(
            (p) =>
              `- ${p.metadata.name}: ${p.metadata.price.toLocaleString(
                "vi-VN"
              )}₫ - ${p.metadata.available ? "In Stock" : "Out of Stock"}`
          )
          .join("\n")}`;
      }

      // Build enhanced promotions info
      let promotionsInfo = "";
      if (
        promotionsContext.success &&
        promotionsContext.promotions.length > 0
      ) {
        promotionsInfo = `Active Offers:\n${promotionsContext.promotions
          .slice(0, 5)
          .map(
            (promo) =>
              `- ${promo.metadata.code}: ${promo.metadata.discount}% off (${
                promo.metadata.discountType || "discount"
              })`
          )
          .join("\n")}`;
      }

      // Build customer context if available
      let customerContextStr = "";
      if (customerContext && Object.keys(customerContext).length > 0) {
        if (customerContext.preferences) {
          customerContextStr += `\nCustomer Preferences: ${customerContext.preferences}`;
        }
        if (customerContext.history) {
          customerContextStr += `\nPrevious Purchases: ${customerContext.history}`;
        }
      }

      // Build messages with enhanced context
      const systemPrompt = this.getSystemPrompt({
        productsContext: productsInfo,
        promotionsContext: promotionsInfo,
      });

      const messages = [
        {
          role: "system",
          content: systemPrompt + customerContextStr,
        },
        ...(ragContext.success && ragContext.results.length > 0
          ? [
              {
                role: "system",
                content: `Relevant Information:\n${ragContext.context}`,
              },
            ]
          : []),
        ...conversationHistory,
        {
          role: "user",
          content: userMessage,
        },
      ].filter(Boolean);

      const response = await this.callGemini(messages);
      const responseText = this.extractResponseText(response);

      if (!responseText) {
        throw new Error("No response text from Gemini");
      }

      return responseText;
    } catch (error) {
      logger.error("[Gemini] Chat error:", error);
      throw error;
    }
  }

  /**
   * Generate product recommendations using RAG + Gemini
   * @param {string} userPreference - User preference description
   * @param {Object} customerContext - Customer context (preferences, history)
   * @returns {Promise<string>} Recommendations
   */
  async generateRecommendations(userPreference, customerContext = {}) {
    try {
      const ragContext = await ragRetriever.multiQueryRetrieve(userPreference);
      const productsContext = await ragRetriever.retrieveProductsByName(
        userPreference
      );

      let contextStr = "";
      if (productsContext.success && productsContext.products.length > 0) {
        contextStr = `Available Products:\n${productsContext.products
          .slice(0, 10)
          .map(
            (p) =>
              `- ${p.metadata.name}: ${p.metadata.price.toLocaleString(
                "vi-VN"
              )}₫ (${p.metadata.category})`
          )
          .join("\n")}`;
      }

      let customerContextStr = "";
      if (customerContext && Object.keys(customerContext).length > 0) {
        if (customerContext.preferences) {
          customerContextStr += `\nCustomer Preferences: ${customerContext.preferences}`;
        }
        if (customerContext.history) {
          customerContextStr += `\nPrevious Interests: ${customerContext.history}`;
        }
      }

      const messages = [
        {
          role: "system",
          content: `You are Bang's Drinks recommendation specialist. You excel at suggesting the perfect drinks based on customer preferences, budget, and past choices.
          
${contextStr}

RECOMMENDATION STYLE:
- Provide 3-5 specific product recommendations with reasons
- Include prices formatted as: 25.000₫
- Consider customer preferences and dietary needs
- Suggest complementary products
- Be enthusiastic and personable
- Respond in Vietnamese if appropriate${customerContextStr}`,
        },
        {
          role: "user",
          content: `Based on my preferences: "${userPreference}", what products would you recommend from Bang's Drinks? Please suggest specific options with prices.`,
        },
      ];

      const response = await this.callGemini(messages);
      return this.extractResponseText(response);
    } catch (error) {
      logger.error("[Gemini] Recommendation error:", error);
      throw error;
    }
  }

  /**
   * Summarize product information
   * @param {string} productName - Product to summarize
   * @returns {Promise<string>} Product summary
   */
  async summarizeProduct(productName) {
    try {
      const ragContext = await ragRetriever.retrieveProductsByName(productName);

      if (!ragContext.success || ragContext.products.length === 0) {
        return `Product "${productName}" not found.`;
      }

      const messages = [
        {
          role: "system",
          content:
            "You are a product information specialist. Provide concise, helpful summaries of products.",
        },
        {
          role: "system",
          content: `Product information:\n${ragContext.products[0].content}`,
        },
        {
          role: "user",
          content: `Please provide a concise summary of this product suitable for a customer browsing online.`,
        },
      ];

      const response = await this.callGemini(messages);
      return this.extractResponseText(response);
    } catch (error) {
      logger.error("[Gemini] Summary error:", error);
      throw error;
    }
  }

  /**
   * Update Gemini configuration
   * @param {Object} config - Configuration object
   */
  setConfig(config) {
    if (config.apiKey) this.apiKey = config.apiKey;
    if (config.model) this.model = config.model;
    if (config.maxTokens) this.maxTokens = config.maxTokens;
    if (config.temperature) this.temperature = config.temperature;
  }

  /**
   * Get current configuration
   * @returns {Object} Current configuration
   */
  getConfig() {
    return {
      model: this.model,
      maxTokens: this.maxTokens,
      temperature: this.temperature,
      configured: this.isConfigured(),
    };
  }

  /**
   * Get API usage information
   * @returns {Object} Usage information
   */
  getUsageInfo() {
    return {
      provider: "Google Gemini",
      model: this.model,
      apiUrl: this.apiUrl,
      configured: this.isConfigured(),
      documentation: "https://ai.google.dev/docs",
    };
  }
}

module.exports = new GeminiService();
