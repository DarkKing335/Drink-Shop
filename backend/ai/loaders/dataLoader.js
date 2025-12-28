/**
 * Data Loader for AI System
 * Fetches product data from MongoDB and creates in-memory documents
 * Simple text-based retrieval without external embeddings
 */

const Product = require("../../models/Product");
const Promotion = require("../../models/Promotion");
const { Document } = require("llamaindex");
const createLogger = require("../../utils/logger");
const logger = createLogger("AIDataLoader");

class DataLoader {
  constructor() {
    this.documents = [];
    this.index = null;
    this.lastIndexUpdate = null;
    this.simpleIndex = {}; // In-memory simple index
  }

  /**
   * Create a document from product data
   * @param {Object} product - Product document from MongoDB
   * @returns {Object} LlamaIndex Document
   */
  createProductDocument(product) {
    const doc = new Document({
      text: this.formatProductText(product),
      metadata: {
        type: "product",
        id: product._id.toString(),
        name: product.name,
        price: product.price,
        category: product.category || "unknown",
        available: product.inStock !== false,
        createdAt: product.createdAt,
      },
    });
    return doc;
  }

  /**
   * Create a document from promotion data
   * @param {Object} promotion - Promotion document from MongoDB
   * @returns {Object} LlamaIndex Document
   */
  createPromotionDocument(promotion) {
    const doc = new Document({
      text: this.formatPromotionText(promotion),
      metadata: {
        type: "promotion",
        id: promotion._id.toString(),
        code: promotion.code,
        discount: promotion.discount,
        discountType: promotion.discountType,
        active: promotion.active !== false,
        endDate: promotion.endDate,
      },
    });
    return doc;
  }

  /**
   * Format product data as readable text for indexing
   * @param {Object} product - Product object
   * @returns {string} Formatted text
   */
  formatProductText(product) {
    const text = `
Product: ${product.name}
Price: ${product.price.toLocaleString("vi-VN")}₫
Description: ${product.description || "No description"}
Category: ${product.category || "Uncategorized"}
Available: ${product.inStock !== false ? "Yes" : "No"}
Toppings: ${(product.toppings || []).join(", ") || "N/A"}
    `.trim();
    return text;
  }

  /**
   * Format promotion data as readable text for indexing
   * @param {Object} promotion - Promotion object
   * @returns {string} Formatted text
   */
  formatPromotionText(promotion) {
    let discountText = "";
    if (promotion.discountType === "percentage") {
      discountText = `${promotion.discount}% off`;
    } else {
      discountText = `${promotion.discount.toLocaleString("vi-VN")}₫ off`;
    }

    const text = `
Promotion: ${promotion.code}
Title: ${promotion.title || "No title"}
Description: ${promotion.description || "No description"}
Discount: ${discountText}
Active: ${promotion.active !== false ? "Yes" : "No"}
Valid from: ${new Date(promotion.startDate).toLocaleDateString("vi-VN")}
Expires: ${new Date(promotion.endDate).toLocaleDateString("vi-VN")}
Minimum order: ${promotion.minOrderAmount || 0} ₫
    `.trim();
    return text;
  }

  /**
   * Load products from database
   * @returns {Promise<Array>} Array of product documents
   */
  async loadProducts() {
    try {
      const products = await Product.find({ inStock: true }).lean();
      logger.info(`[AI] Loaded ${products.length} products from database`);
      return products.map((p) => this.createProductDocument(p));
    } catch (error) {
      logger.error("[AI] Error loading products:", error);
      return [];
    }
  }

  /**
   * Load promotions from database
   * @returns {Promise<Array>} Array of promotion documents
   */
  async loadPromotions() {
    try {
      const promotions = await Promotion.find({ active: true }).lean();
      logger.info(`[AI] Loaded ${promotions.length} promotions from database`);
      return promotions.map((p) => this.createPromotionDocument(p));
    } catch (error) {
      logger.error("[AI] Error loading promotions:", error);
      return [];
    }
  }

  /**
   * Load all data and build index
   * @returns {Promise<void>}
   */
  async loadAllData() {
    try {
      logger.info("[AI] Starting data load for indexing...");

      // Load products and promotions
      const productDocs = await this.loadProducts();
      const promotionDocs = await this.loadPromotions();

      this.documents = [...productDocs, ...promotionDocs];
      logger.info(
        `[AI] Total documents prepared for indexing: ${this.documents.length}`
      );

      // Build index
      await this.buildIndex();
      this.lastIndexUpdate = new Date();

      logger.info("[AI] Data loading and indexing complete");
    } catch (error) {
      logger.error("[AI] Error during data loading:", error);
      throw error;
    }
  }

  /**
   * Build simple text index from documents
   * Uses keyword matching instead of embeddings for simplicity
   * @returns {Promise<void>}
   */
  async buildIndex() {
    try {
      if (this.documents.length === 0) {
        logger.warn("[AI] No documents to index");
        return;
      }

      logger.info(
        `[AI] Building in-memory index with ${this.documents.length} documents...`
      );

      // Create simple keyword index
      this.simpleIndex = {};
      this.documents.forEach((doc) => {
        // Extract keywords from document text
        const text = doc.text || "";
        const keywords = text.toLowerCase().split(/\s+/);

        keywords.forEach((keyword) => {
          if (keyword.length > 2) {
            // Skip short words
            if (!this.simpleIndex[keyword]) {
              this.simpleIndex[keyword] = [];
            }
            this.simpleIndex[keyword].push(doc);
          }
        });
      });

      // Mark index as ready (use simpleIndex instead of LlamaIndex)
      this.index = true; // Simple flag to indicate index is ready

      logger.info("[AI] In-memory index built successfully");
    } catch (error) {
      logger.error("[AI] Error building index:", error);
      throw error;
    }
  }

  /**
   * Refresh index with latest data
   * @returns {Promise<void>}
   */
  async refreshIndex() {
    try {
      logger.info("[AI] Refreshing index...");
      await this.loadAllData();
      logger.info("[AI] Index refreshed");
    } catch (error) {
      logger.error("[AI] Error refreshing index:", error);
      throw error;
    }
  }

  /**
   * Get the current index
   * @returns {Object|null} LlamaIndex index or null if not built
   */
  getIndex() {
    return this.index;
  }

  /**
   * Get all documents
   * @returns {Array} Array of documents
   */
  getDocuments() {
    return this.documents;
  }

  /**
   * Get index metadata
   * @returns {Object} Metadata about the index
   */
  getMetadata() {
    return {
      documentCount: this.documents.length,
      lastUpdate: this.lastIndexUpdate,
      ready: this.index !== null,
    };
  }
}

module.exports = new DataLoader();
