/**
 * RAG Retriever
 * Implements Retrieval-Augmented Generation using LlamaIndex
 * Performs similarity search and context generation for user queries
 */

const dataLoader = require("../loaders/dataLoader");
const createLogger = require("../../utils/logger");
const logger = createLogger("RAGRetriever");

class RAGRetriever {
  constructor() {
    this.topK = 5; // Number of top results to retrieve
    this.minSimilarityScore = 0.3; // Minimum similarity threshold
  }

  /**
   * Retrieve relevant context for a query
   * @param {string} query - User query
   * @param {number} topK - Number of results to return (optional)
   * @returns {Promise<Object>} Retrieval results with context
   */
  async retrieve(query, topK = this.topK, attempt = 0) {
    try {
      const index = dataLoader.getIndex();
      if (!index) {
        if (attempt > 0) {
          logger.warn("[RAG] Index not ready after reload attempt");
          return {
            success: false,
            error: "Index not ready",
            results: [],
            context: "",
          };
        }
        logger.warn("[RAG] Index not ready, refreshing once...");
        await dataLoader.loadAllData();
        return this.retrieve(query, topK, attempt + 1);
      }

      logger.info(`[RAG] Retrieving context for query: "${query}"`);

      // Use simple keyword matching on documents
      const documents = dataLoader.getDocuments();
      const queryKeywords = query.toLowerCase().split(/\s+/);

      // Calculate relevance scores for each document
      const results = documents.map((doc, idx) => {
        const docText = (doc.text || "").toLowerCase();
        let matchCount = 0;

        queryKeywords.forEach((keyword) => {
          if (keyword.length > 2 && docText.includes(keyword)) {
            matchCount++;
          }
        });

        const score = matchCount > 0 ? matchCount / queryKeywords.length : 0;

        return {
          rank: idx + 1,
          content: doc.text || "",
          score: score,
          metadata: doc.metadata || {},
          sourceType: doc.metadata?.type || "unknown",
        };
      });

      // Sort by score and filter
      const sorted = results.sort((a, b) => b.score - a.score);
      const filtered = sorted
        .filter((r) => r.score >= this.minSimilarityScore)
        .slice(0, topK);

      logger.info(
        `[RAG] Retrieved ${filtered.length}/${results.length} results above threshold`
      );

      return {
        success: true,
        query,
        results: filtered,
        context: this.generateContext(filtered),
        metadata: {
          totalRetrieved: results.length,
          relevantResults: filtered.length,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      logger.error("[RAG] Retrieval error:", error);
      return {
        success: false,
        error: error.message,
        results: [],
        context: "",
      };
    }
  }

  /**
   * Generate formatted context from retrieved results
   * @param {Array} results - Retrieved results
   * @returns {string} Formatted context string
   */
  generateContext(results) {
    if (results.length === 0) {
      return "No relevant information found in the database.";
    }

    let context = "Retrieved Information:\n\n";

    results.forEach((result, index) => {
      context += `[${index + 1}] ${result.sourceType.toUpperCase()}\n`;
      context += `Relevance: ${(result.score * 100).toFixed(1)}%\n`;
      context += `Content: ${result.content}\n`;

      if (Object.keys(result.metadata).length > 0) {
        context += `Metadata: ${JSON.stringify(result.metadata)}\n`;
      }

      context += "\n";
    });

    return context;
  }

  /**
   * Retrieve specific product information
   * @param {string} productName - Product name to search for
   * @returns {Promise<Array>} Products matching the name
   */
  async retrieveProductsByName(productName) {
    try {
      const results = await this.retrieve(productName, 5);

      // Filter for product type results
      const products = results.results.filter(
        (r) => r.sourceType === "product"
      );

      return {
        success: true,
        products,
        count: products.length,
      };
    } catch (error) {
      logger.error("[RAG] Error retrieving products:", error);
      return {
        success: false,
        error: error.message,
        products: [],
        count: 0,
      };
    }
  }

  /**
   * Retrieve active promotions
   * @param {string} query - Optional query to filter promotions
   * @returns {Promise<Array>} Active promotions
   */
  async retrievePromotions(query = "") {
    try {
      const searchQuery = query || "active promotions discount coupon offers";
      const results = await this.retrieve(searchQuery, 10);

      // Filter for promotion type results
      const promotions = results.results.filter(
        (r) => r.sourceType === "promotion"
      );

      return {
        success: true,
        promotions,
        count: promotions.length,
      };
    } catch (error) {
      logger.error("[RAG] Error retrieving promotions:", error);
      return {
        success: false,
        error: error.message,
        promotions: [],
        count: 0,
      };
    }
  }

  /**
   * Perform multi-query retrieval for comprehensive results
   * Breaks down complex queries and retrieves from multiple angles
   * @param {string} query - Original query
   * @returns {Promise<Object>} Combined retrieval results
   */
  async multiQueryRetrieve(query) {
    try {
      // Generate variations of the query
      const queryVariations = this.generateQueryVariations(query);

      const createLogger = require("../../utils/logger");
      const logger = createLogger("RAGRetriever");
      logger.info(
        `[RAG] Performing multi-query retrieval with ${queryVariations.length} variations`
      );

      // Retrieve for each variation
      const retrievalPromises = queryVariations.map((q) => this.retrieve(q, 3));
      const allResults = await Promise.all(retrievalPromises);

      // Combine and deduplicate results
      const combinedResults = this.deduplicateResults(
        allResults.flatMap((r) => r.results)
      );

      return {
        success: true,
        originalQuery: query,
        queryVariations,
        results: combinedResults.slice(0, this.topK),
        context: this.generateContext(combinedResults.slice(0, this.topK)),
        metadata: {
          variationsUsed: queryVariations.length,
          totalUnique: combinedResults.length,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      const createLogger = require("../../utils/logger");
      const logger = createLogger("RAGRetriever");
      logger.error("[RAG] Multi-query retrieval error:", error);
      return {
        success: false,
        error: error.message,
        results: [],
        context: "",
      };
    }
  }

  /**
   * Generate query variations for multi-query retrieval
   * @param {string} query - Original query
   * @returns {Array} Array of query variations
   */
  generateQueryVariations(query) {
    return [
      query,
      `What is ${query}`,
      `Tell me about ${query}`,
      `Find ${query}`,
      `Search for ${query}`,
    ];
  }

  /**
   * Deduplicate and rank results
   * @param {Array} results - Array of results
   * @returns {Array} Deduplicated and ranked results
   */
  deduplicateResults(results) {
    const seen = new Map();

    results.forEach((result) => {
      const key = `${result.sourceType}-${
        result.metadata.id || result.content
      }`;

      if (seen.has(key)) {
        // Update score if this result has higher relevance
        const existing = seen.get(key);
        if (result.score > existing.score) {
          seen.set(key, result);
        }
      } else {
        seen.set(key, result);
      }
    });

    // Convert to array and sort by score
    return Array.from(seen.values()).sort((a, b) => b.score - a.score);
  }

  /**
   * Set retrieval parameters
   * @param {Object} params - Parameters object
   */
  setParameters(params) {
    if (params.topK !== undefined) this.topK = params.topK;
    if (params.minSimilarityScore !== undefined)
      this.minSimilarityScore = params.minSimilarityScore;
  }

  /**
   * Get retriever statistics
   * @returns {Object} Retriever statistics
   */
  getStats() {
    return {
      topK: this.topK,
      minSimilarityScore: this.minSimilarityScore,
      indexReady: dataLoader.getIndex() !== null,
      indexMetadata: dataLoader.getMetadata(),
    };
  }
}

module.exports = new RAGRetriever();
