/**
 * AI Service Provider Factory
 * Dynamically selects between OpenAI and Google Gemini based on configuration
 * Provides a unified interface for both providers
 */

const openaiService = require("./openaiService");
const geminiService = require("./geminiService");
const createLogger = require("../../utils/logger");
const logger = createLogger("AIServiceProvider");

class AIServiceProvider {
  constructor() {
    this.provider = process.env.AI_PROVIDER || "openai";
    this.validateProvider();
  }

  /**
   * Validate and set provider
   */
  validateProvider() {
    const validProviders = ["openai", "gemini"];

    if (!validProviders.includes(this.provider)) {
      logger.warn(
        `[AI Provider] Invalid provider "${this.provider}", defaulting to "openai"`
      );
      this.provider = "openai";
    }

    logger.info(`[AI Provider] Using provider: ${this.provider}`);
  }

  /**
   * Get the active service instance
   * @returns {Object} Active AI service (OpenAI or Gemini)
   */
  getService() {
    return this.provider === "gemini" ? geminiService : openaiService;
  }

  /**
   * Check if AI is properly configured
   * @returns {boolean}
   */
  isConfigured() {
    return this.getService().isConfigured();
  }

  /**
   * Simple chat
   * @param {string} userMessage
   * @param {Array} conversationHistory
   * @returns {Promise<string>}
   */
  async chat(userMessage, conversationHistory = []) {
    return this.getService().chat(userMessage, conversationHistory);
  }

  /**
   * Chat with agent (OpenAI only for now)
   * @param {string} userMessage
   * @param {Array} conversationHistory
   * @returns {Promise<Object>}
   */
  async chatWithAgent(userMessage, conversationHistory = []) {
    if (this.provider === "gemini") {
      // Gemini doesn't support function calling yet, fall back to chat
      const response = await this.chat(userMessage, conversationHistory);
      return {
        success: true,
        response,
        toolsUsed: [],
        toolResults: [],
        reasoning: "Gemini provider - agent tools not yet supported",
      };
    }

    return openaiService.chatWithAgent(userMessage, conversationHistory);
  }

  /**
   * Generate recommendations
   * @param {string} userPreference
   * @returns {Promise<string>}
   */
  async generateRecommendations(userPreference) {
    return this.getService().generateRecommendations(userPreference);
  }

  /**
   * Summarize product
   * @param {string} productName
   * @returns {Promise<string>}
   */
  async summarizeProduct(productName) {
    return this.getService().summarizeProduct(productName);
  }

  /**
   * Get configuration
   * @returns {Object}
   */
  getConfig() {
    return {
      ...this.getService().getConfig(),
      provider: this.provider,
    };
  }

  /**
   * Update configuration
   * @param {Object} config
   */
  setConfig(config) {
    if (config.provider && ["openai", "gemini"].includes(config.provider)) {
      this.provider = config.provider;
      logger.info(`[AI Provider] Switched to provider: ${this.provider}`);
    }

    // Pass configuration to the appropriate service
    const service = this.getService();
    const { provider, ...serviceConfig } = config;

    if (Object.keys(serviceConfig).length > 0) {
      service.setConfig(serviceConfig);
    }
  }

  /**
   * Get provider information
   * @returns {Object}
   */
  getProviderInfo() {
    const openaiInfo = {
      name: "OpenAI",
      models: ["gpt-4", "gpt-4-turbo", "gpt-3.5-turbo"],
      capabilities: ["chat", "agent", "recommendations", "summarization"],
      configured: openaiService.isConfigured(),
      apiKey: "OPENAI_API_KEY",
      documentation: "https://platform.openai.com/docs",
    };

    const geminiInfo = {
      name: "Google Gemini",
      models: ["gemini-pro", "gemini-pro-vision"],
      capabilities: ["chat", "recommendations", "summarization"],
      configured: geminiService.isConfigured(),
      apiKey: "GEMINI_API_KEY",
      documentation: "https://ai.google.dev/docs",
    };

    return {
      active: this.provider,
      providers: {
        openai: openaiInfo,
        gemini: geminiInfo,
      },
      activeConfig: this.getConfig(),
    };
  }

  /**
   * List available providers
   * @returns {Array}
   */
  listProviders() {
    return ["openai", "gemini"];
  }

  /**
   * Check provider capabilities
   * @param {string} capability - Capability to check (e.g., 'agent', 'chat')
   * @returns {boolean}
   */
  hasCapability(capability) {
    const capabilities =
      this.provider === "gemini"
        ? ["chat", "recommendations", "summarization"]
        : ["chat", "agent", "recommendations", "summarization"];

    return capabilities.includes(capability);
  }

  /**
   * Get system prompt
   * @returns {string}
   */
  getSystemPrompt() {
    return this.getService().getSystemPrompt();
  }
}

module.exports = new AIServiceProvider();
