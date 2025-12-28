/**
 * Product AI Agent
 * Implements agent-based reasoning with multiple tools for product information queries
 * Uses step-by-step reasoning to select appropriate tools and provide refined responses
 */

const ragRetriever = require("../retrievers/ragRetriever");
const Product = require("../../models/Product");
const Promotion = require("../../models/Promotion");
const createLogger = require("../../utils/logger");
const logger = createLogger("ProductAgent");

class ProductAgent {
  constructor() {
    this.tools = this.initializeTools();
    this.conversationHistory = [];
    this.maxSteps = 10;
  }

  /**
   * Initialize available tools for the agent
   * @returns {Array} Array of tool definitions
   */
  initializeTools() {
    return [
      {
        name: "search_products",
        description:
          "Search for products by name, category, or keywords. Returns product details including price, description, and availability.",
        parameters: {
          query: "string - Product name or keyword to search for",
          limit: "number - Maximum number of results to return (default: 5)",
        },
        execute: this.searchProducts.bind(this),
      },
      {
        name: "get_product_pricing",
        description:
          "Get detailed pricing information for a product including base price and any applicable discounts.",
        parameters: {
          productId: "string - MongoDB product ID or product name",
        },
        execute: this.getProductPricing.bind(this),
      },
      {
        name: "check_promotions",
        description:
          "Check active promotions and discount codes applicable to products or orders.",
        parameters: {
          query:
            "string - Optional query to filter promotions (e.g., 'discount', 'coupon')",
          includeExpired:
            "boolean - Whether to include expired promotions (default: false)",
        },
        execute: this.checkPromotions.bind(this),
      },
      {
        name: "check_product_availability",
        description:
          "Check if a product is in stock and available for purchase.",
        parameters: {
          productName: "string - Name of the product to check",
        },
        execute: this.checkProductAvailability.bind(this),
      },
      {
        name: "get_product_details",
        description:
          "Get comprehensive details about a specific product including ingredients, ratings, and description.",
        parameters: {
          productName: "string - Name of the product",
        },
        execute: this.getProductDetails.bind(this),
      },
      {
        name: "get_product_recommendations",
        description:
          "Get product recommendations based on category or user preference.",
        parameters: {
          category: "string - Product category (e.g., 'coffee', 'tea')",
          limit: "number - Number of recommendations (default: 5)",
        },
        execute: this.getProductRecommendations.bind(this),
      },
      {
        name: "calculate_discount",
        description:
          "Calculate the final price of a product or order after applying promotions.",
        parameters: {
          productPrice: "number - Original product price in VND",
          promoCode: "string - Promotion code to apply",
          quantity: "number - Quantity of items (default: 1)",
        },
        execute: this.calculateDiscount.bind(this),
      },
    ];
  }

  /**
   * Search for products using RAG retriever
   * @param {string} query - Search query
   * @param {number} limit - Max results
   * @returns {Promise<Object>} Search results
   */
  async searchProducts(query, limit = 5) {
    try {
      const createLogger = require("../../utils/logger");
      const logger = createLogger("ProductAgent");
      logger.info(`[Agent] Searching products for: "${query}"`);

      const retrieval = await ragRetriever.retrieve(query, limit);

      const products = retrieval.results
        .filter((r) => r.sourceType === "product")
        .slice(0, limit)
        .map((r) => ({
          score: r.score,
          metadata: r.metadata,
          content: r.content,
        }));

      return {
        success: true,
        count: products.length,
        products,
      };
    } catch (error) {
      const createLogger = require("../../utils/logger");
      const logger = createLogger("ProductAgent");
      logger.error("[Agent] Search error:", error);
      return {
        success: false,
        error: error.message,
        products: [],
      };
    }
  }

  /**
   * Get detailed pricing information
   * @param {string} productId - Product ID or name
   * @returns {Promise<Object>} Pricing information
   */
  async getProductPricing(productId) {
    try {
      const createLogger = require("../../utils/logger");
      const logger = createLogger("ProductAgent");
      logger.info(`[Agent] Getting pricing for: "${productId}"`);

      // Try to find by ID first, then by name
      let product = await Product.findById(productId).lean();

      if (!product) {
        product = await Product.findOne({
          name: new RegExp(productId, "i"),
        }).lean();
      }

      if (!product) {
        return {
          success: false,
          error: "Product not found",
        };
      }

      // Get applicable promotions
      const promotions = await Promotion.find({
        active: true,
        $or: [
          { applicableProducts: { $size: 0 } },
          { applicableProducts: product._id },
        ],
      }).lean();

      // Calculate discount
      let discount = 0;
      let discountAmount = 0;

      if (promotions.length > 0) {
        const promo = promotions[0];
        if (promo.discountPercentage) {
          discount = promo.discountPercentage;
          discountAmount = (product.price * discount) / 100;
        } else if (promo.discountAmount) {
          discountAmount = promo.discountAmount;
          discount = (discountAmount / product.price) * 100;
        }
      }

      return {
        success: true,
        product: {
          name: product.name,
          id: product._id,
        },
        pricing: {
          basePrice: product.price,
          discount: {
            percentage: discount,
            amount: discountAmount,
          },
          finalPrice: product.price - discountAmount,
          currency: "VND",
        },
        applicablePromotions: promotions.map((p) => ({
          code: p.code,
          description: p.description,
        })),
      };
    } catch (error) {
      logger.error("[Agent] Pricing error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Check active promotions
   * @param {string} query - Search query
   * @param {boolean} includeExpired - Include expired promotions
   * @returns {Promise<Object>} Promotions
   */
  async checkPromotions(query = "", includeExpired = false) {
    try {
      const createLogger = require("../../utils/logger");
      const logger = createLogger("ProductAgent");
      logger.info(`[Agent] Checking promotions with query: "${query}"`);

      const filter = {
        ...(includeExpired ? {} : { active: true }),
        ...(includeExpired ? {} : { expiresAt: { $gt: new Date() } }),
      };

      let promotions = await Promotion.find(filter).lean();

      // Filter by query if provided
      if (query) {
        const retrieval = await ragRetriever.retrievePromotions(query);
        if (retrieval.success && retrieval.promotions.length > 0) {
          const promotionIds = retrieval.promotions.map((p) => p.metadata.id);
          promotions = promotions.filter((p) =>
            promotionIds.includes(p._id.toString())
          );
        }
      }

      return {
        success: true,
        count: promotions.length,
        promotions: promotions.map((p) => ({
          code: p.code,
          description: p.description,
          discount: p.discountPercentage
            ? `${p.discountPercentage}% off`
            : `${p.discountAmount.toLocaleString("vi-VN")}₫ off`,
          validUntil: new Date(p.expiresAt).toLocaleDateString("vi-VN"),
          minimumOrder: p.minimumOrderValue,
        })),
      };
    } catch (error) {
      logger.error("[Agent] Promotions error:", error);
      return {
        success: false,
        error: error.message,
        promotions: [],
      };
    }
  }

  /**
   * Check product availability
   * @param {string} productName - Product name
   * @returns {Promise<Object>} Availability status
   */
  async checkProductAvailability(productName) {
    try {
      logger.info(`[Agent] Checking availability for: "${productName}"`);

      const product = await Product.findOne({
        name: new RegExp(productName, "i"),
      }).lean();

      if (!product) {
        return {
          success: false,
          error: "Product not found",
        };
      }

      return {
        success: true,
        product: {
          name: product.name,
          id: product._id,
        },
        availability: {
          available: product.available !== false,
          inStock: product.stock > 0,
          stock: product.stock || 0,
          message: product.stock > 0 ? "In stock" : "Out of stock",
        },
      };
    } catch (error) {
      logger.error("[Agent] Availability error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get comprehensive product details
   * @param {string} productName - Product name
   * @returns {Promise<Object>} Product details
   */
  async getProductDetails(productName) {
    try {
      logger.info(`[Agent] Getting details for: "${productName}"`);

      const product = await Product.findOne({
        name: new RegExp(productName, "i"),
      }).lean();

      if (!product) {
        return {
          success: false,
          error: "Product not found",
        };
      }

      return {
        success: true,
        product: {
          name: product.name,
          id: product._id,
          price: product.price,
          description: product.description,
          category: product.category,
          rating: product.rating || "Not rated",
          ingredients: product.ingredients || [],
          available: product.available !== false,
          stock: product.stock || 0,
          image: product.image,
        },
      };
    } catch (error) {
      logger.error("[Agent] Details error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get product recommendations
   * @param {string} category - Product category
   * @param {number} limit - Number of recommendations
   * @returns {Promise<Object>} Recommendations
   */
  async getProductRecommendations(category, limit = 5) {
    try {
      logger.info(
        `[Agent] Getting recommendations for category: "${category}"`
      );

      const query = category ? { category: new RegExp(category, "i") } : {};

      const products = await Product.find(query).limit(limit).lean();

      return {
        success: true,
        category,
        count: products.length,
        recommendations: products.map((p) => ({
          name: p.name,
          price: p.price,
          rating: p.rating || "Not rated",
          description: p.description,
        })),
      };
    } catch (error) {
      logger.error("[Agent] Recommendations error:", error);
      return {
        success: false,
        error: error.message,
        recommendations: [],
      };
    }
  }

  /**
   * Calculate discount on product or order
   * @param {number} productPrice - Original price
   * @param {string} promoCode - Promotion code
   * @param {number} quantity - Quantity
   * @returns {Promise<Object>} Calculated pricing
   */
  async calculateDiscount(productPrice, promoCode, quantity = 1) {
    try {
      logger.info(
        `[Agent] Calculating discount for price ${productPrice} with code ${promoCode}`
      );

      const promotion = await Promotion.findOne({
        code: new RegExp(promoCode, "i"),
        active: true,
      }).lean();

      if (!promotion) {
        return {
          success: false,
          error: "Promotion code not found or expired",
        };
      }

      let discountAmount = 0;

      if (promotion.discountPercentage) {
        discountAmount = (productPrice * promotion.discountPercentage) / 100;
      } else if (promotion.discountAmount) {
        discountAmount = promotion.discountAmount;
      }

      const subtotal = productPrice * quantity;
      const totalDiscount = discountAmount * quantity;
      const finalPrice = subtotal - totalDiscount;

      return {
        success: true,
        pricing: {
          original: subtotal,
          discount: totalDiscount,
          final: finalPrice,
          currency: "VND",
          quantity,
        },
        promotion: {
          code: promotion.code,
          description: promotion.description,
        },
      };
    } catch (error) {
      logger.error("[Agent] Discount calculation error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get all available tools
   * @returns {Array} Tool definitions
   */
  getTools() {
    return this.tools.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    }));
  }

  /**
   * Execute a tool by name
   * @param {string} toolName - Name of the tool
   * @param {Object} parameters - Tool parameters
   * @returns {Promise<Object>} Tool execution result
   */
  async executeTool(toolName, parameters = {}) {
    const tool = this.tools.find((t) => t.name === toolName);

    if (!tool) {
      return {
        success: false,
        error: `Tool not found: ${toolName}`,
      };
    }

    try {
      return await tool.execute(
        parameters.query ||
          parameters.productId ||
          parameters.productName ||
          parameters.category ||
          parameters.productPrice,
        parameters.limit ||
          parameters.includeExpired ||
          parameters.promoCode ||
          parameters.quantity
      );
    } catch (error) {
      logger.error(`[Agent] Error executing tool ${toolName}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Add message to conversation history
   * @param {string} role - Message role (user, assistant, tool)
   * @param {string} content - Message content
   * @param {string} toolName - Tool name if applicable
   */
  addToHistory(role, content, toolName = null) {
    this.conversationHistory.push({
      role,
      content,
      toolName,
      timestamp: new Date(),
    });
  }

  /**
   * Get conversation history
   * @returns {Array} Conversation history
   */
  getHistory() {
    return this.conversationHistory;
  }

  /**
   * Clear conversation history
   */
  clearHistory() {
    this.conversationHistory = [];
  }
}

module.exports = new ProductAgent();
