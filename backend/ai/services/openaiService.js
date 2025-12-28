/**
 * OpenAI Service Wrapper
 * Handles LLM interactions with configurable API key and model selection
 * Supports multi-turn conversations and tool-based reasoning
 */

const axios = require("axios");
const productAgent = require("../agents/productAgent");
const ragRetriever = require("../retrievers/ragRetriever");
const createLogger = require("../../utils/logger");
const logger = createLogger("OpenAIService");

class OpenAIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || "gpt-4";
    this.apiUrl = "https://api.openai.com/v1/chat/completions";
    this.maxTokens = process.env.OPENAI_MAX_TOKENS || 1024;
    this.temperature = parseFloat(process.env.OPENAI_TEMPERATURE || "0.7");
  }

  /**
   * Check if OpenAI API is configured
   * @returns {boolean} True if API key is set
   */
  isConfigured() {
    return Boolean(this.apiKey);
  }

  /**
   * Create system prompt for the AI
   * @returns {string} System prompt
   */
  getSystemPrompt() {
    return `You are Bang's Drinks AI Assistant, a helpful and knowledgeable customer service representative.
You have access to a product database and can help customers with:
- Finding products by name or category
- Checking product pricing and current promotions
- Providing product details and recommendations
- Calculating discounts with promotional codes
- Answering questions about product availability
- Suggesting products based on customer preferences

Always be friendly, professional, and provide accurate information.
When uncertain, acknowledge the limitation and suggest alternatives.
Respond in Vietnamese when the user speaks Vietnamese.
Format prices with comma separators and add ₫ currency symbol.

Available tools you can use:
${productAgent
  .getTools()
  .map((t) => `- ${t.name}: ${t.description}`)
  .join("\n")}`;
  }

  /**
   * Call OpenAI API for chat completion
   * @param {Array} messages - Conversation history
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} API response
   */
  async callOpenAI(messages, options = {}) {
    if (!this.isConfigured()) {
      throw new Error(
        "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable."
      );
    }

    try {
      const payload = {
        model: options.model || this.model,
        messages,
        max_tokens: options.maxTokens || this.maxTokens,
        temperature: options.temperature || this.temperature,
        ...(options.tools && { tools: options.tools }),
        ...(options.toolChoice && { tool_choice: options.toolChoice }),
      };

      logger.info(
        `[OpenAI] Calling ${this.model} with ${messages.length} messages`
      );

      const response = await axios.post(this.apiUrl, payload, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
      });

      return response.data;
    } catch (error) {
      logger.error(
        "[OpenAI] API call error:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  /**
   * Simple chat completion without tool use
   * @param {string} userMessage - User message
   * @param {Array} conversationHistory - Previous messages
   * @returns {Promise<string>} Assistant response
   */
  async chat(userMessage, conversationHistory = []) {
    try {
      // Retrieve relevant context using RAG
      const ragContext = await ragRetriever.retrieve(userMessage, 5);

      // Build messages with context
      const messages = [
        {
          role: "system",
          content: this.getSystemPrompt(),
        },
        ...(ragContext.success && ragContext.results?.length > 0
          ? [{
              role: "system",
              content: `Relevant information from database:\n${ragContext.context}`,
            }]
          : []),
        ...conversationHistory,
        {
          role: "user",
          content: userMessage,
        },
      ];

      const response = await this.callOpenAI(messages);

      if (response.choices && response.choices.length > 0) {
        return response.choices[0].message.content;
      }

      throw new Error("No response from OpenAI");
    } catch (error) {
      logger.error("[OpenAI] Chat error:", error);
      throw error;
    }
  }

  /**
   * Chat with agent tool use for complex queries
   * @param {string} userMessage - User message
   * @param {Array} conversationHistory - Previous messages
   * @returns {Promise<Object>} Agent reasoning and response
   */
  async chatWithAgent(userMessage, conversationHistory = []) {
    try {
      logger.info(`[OpenAI] Starting agent reasoning for: "${userMessage}"`);

      const messages = [
        {
          role: "system",
          content: this.getSystemPrompt(),
        },
        ...conversationHistory,
        {
          role: "user",
          content: userMessage,
        },
      ];

      const tools = this.formatToolsForOpenAI(productAgent.getTools());

      const response = await this.callOpenAI(messages, {
        tools,
        toolChoice: "auto",
      });

      // Handle tool use if present
      if (response.choices[0].message.tool_calls) {
        return await this.handleToolCalls(
          response.choices[0].message.tool_calls,
          messages,
          response
        );
      }

      // Regular response without tool use
      return {
        success: true,
        response: response.choices[0].message.content,
        toolsUsed: [],
        reasoning: "Responded directly without requiring tool use",
      };
    } catch (error) {
      logger.error("[OpenAI] Agent chat error:", error);
      throw error;
    }
  }

  /**
   * Format tools for OpenAI function calling
   * @param {Array} tools - Agent tools
   * @returns {Array} OpenAI tool format
   */
  formatToolsForOpenAI(tools) {
    return tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: {
          type: "object",
          properties: this.formatParameters(tool.parameters),
          required: this.getRequiredParams(tool.parameters),
        },
      },
    }));
  }

  /**
   * Format tool parameters for OpenAI schema
   * @param {Object} params - Tool parameters
   * @returns {Object} Formatted properties
   */
  formatParameters(params) {
    const properties = {};

    Object.entries(params).forEach(([key, description]) => {
      const type = description.includes("number") ? "number" : "string";
      properties[key] = {
        type,
        description,
      };
    });

    return properties;
  }

  /**
   * Get required parameters
   * @param {Object} params - Tool parameters
   * @returns {Array} Required parameter names
   */
  getRequiredParams(params) {
    return Object.keys(params).filter(
      (key) =>
        !params[key].includes("default") && !params[key].includes("optional")
    );
  }

  /**
   * Handle tool calls from OpenAI response
   * @param {Array} toolCalls - Tool calls from OpenAI
   * @param {Array} messages - Conversation messages
   * @param {Object} initialResponse - Initial API response
   * @returns {Promise<Object>} Final response after tool execution
   */
  async handleToolCalls(toolCalls, messages, initialResponse) {
    try {
      logger.info(`[OpenAI] Processing ${toolCalls.length} tool calls`);

      const toolResults = [];

      // Execute each tool
      for (const toolCall of toolCalls) {
        const toolName = toolCall.function.name;
        const toolParams = JSON.parse(toolCall.function.arguments);

        logger.info(`[OpenAI] Executing tool: ${toolName}`, toolParams);

        const result = await productAgent.executeTool(toolName, toolParams);

        toolResults.push({
          toolCall,
          result,
        });

        productAgent.addToHistory("tool", JSON.stringify(result), toolName);
      }

      // Build updated messages with tool results
      const updatedMessages = [
        ...messages,
        {
          role: "assistant",
          content: initialResponse.choices[0].message.content,
          tool_calls: toolCalls,
        },
      ];

      // Add tool results
      toolCalls.forEach((toolCall, index) => {
        updatedMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(toolResults[index].result),
        });
      });

      // Get final response
      const finalResponse = await this.callOpenAI(updatedMessages);

      return {
        success: true,
        response: finalResponse.choices[0].message.content,
        toolsUsed: toolCalls.map((tc) => tc.function.name),
        toolResults,
        reasoning: "Used tools to gather information for response",
      };
    } catch (error) {
      logger.error("[OpenAI] Tool handling error:", error);
      throw error;
    }
  }

  /**
   * Generate product recommendations using RAG + LLM
   * @param {string} userPreference - User preference description
   * @returns {Promise<string>} Recommendations
   */
  async generateRecommendations(userPreference) {
    try {
      const ragContext = await ragRetriever.retrieve(userPreference, 10);

      const messages = [
        {
          role: "system",
          content:
            "You are a helpful product recommendation assistant. Based on user preferences and available products, provide thoughtful recommendations.",
        },
        {
          role: "system",
          content: `Available products:\n${ragContext.context}`,
        },
        {
          role: "user",
          content: `Based on my preferences: "${userPreference}", what products would you recommend?`,
        },
      ];

      const response = await this.callOpenAI(messages);
      return response.choices[0].message.content;
    } catch (error) {
      logger.error("[OpenAI] Recommendation error:", error);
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

      const response = await this.callOpenAI(messages);
      return response.choices[0].message.content;
    } catch (error) {
      logger.error("[OpenAI] Summary error:", error);
      throw error;
    }
  }

  /**
   * Update OpenAI configuration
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
}

module.exports = new OpenAIService();
