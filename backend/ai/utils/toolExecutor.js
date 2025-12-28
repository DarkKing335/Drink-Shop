/**
 * Tool Executor for Bang's Drinks AI
 * Executes tools and formats responses
 */

const productAgent = require("../agents/productAgent");
const ragRetriever = require("../retrievers/ragRetriever");
const createLogger = require("../../utils/logger");
const logger = createLogger("ToolExecutor");

/**
 * Execute a tool and return formatted result
 * @param {string} tool - Tool name
 * @param {Object} args - Tool arguments
 * @returns {Promise<Object>} { success, data, formatted_message }
 */
async function executeTool(tool, args) {
  try {
    logger.info(`[Tool Executor] Executing: ${tool}`, args);

    let result;

    switch (tool) {
      case "check_promotions":
        result = await executeCheckPromotions(args);
        break;

      case "get_product_info":
        result = await executeGetProductInfo(args);
        break;

      case "check_price":
        result = await executeCheckPrice(args);
        break;

      case "recommend_drinks":
        result = await executeRecommendDrinks(args);
        break;

      case "check_availability":
        result = await executeCheckAvailability(args);
        break;

      case "search_by_price":
        result = await executeSearchByPrice(args);
        break;

      default:
        return {
          success: false,
          error: `Unknown tool: ${tool}`,
        };
    }

    return {
      success: true,
      tool,
      data: result,
      formatted_message: formatToolResult(tool, result),
    };
  } catch (error) {
    logger.error(`[Tool Executor] Error executing ${tool}:`, error);
    return {
      success: false,
      tool,
      error: error.message,
    };
  }
}

/**
 * Check active promotions
 */
async function executeCheckPromotions(args) {
  const ragContext = await ragRetriever.retrievePromotions(
    args.filterType || ""
  );

  if (!ragContext.success || ragContext.promotions.length === 0) {
    return {
      promotions: [],
      message: "Hiện tại không có chương trình khuyến mãi nào.",
    };
  }

  return {
    promotions: ragContext.promotions.map((p) => ({
      code: p.metadata.code,
      discount: p.metadata.discount,
      type: p.metadata.discountType || "discount",
      active: p.metadata.active,
      description: p.content,
    })),
    count: ragContext.promotions.length,
  };
}

/**
 * Get product information
 */
async function executeGetProductInfo(args) {
  const query = args.query || "";
  const ragContext = await ragRetriever.retrieveProductsByName(query);

  if (!ragContext.success || ragContext.products.length === 0) {
    return {
      products: [],
      message: query
        ? `Không tìm thấy sản phẩm "${query}".`
        : "Không có sản phẩm nào.",
    };
  }

  return {
    products: ragContext.products.map((p) => ({
      name: p.metadata.name,
      price: p.metadata.price,
      category: p.metadata.category,
      available: p.metadata.available,
      description: p.content,
    })),
    count: ragContext.products.length,
    query,
  };
}

/**
 * Check product price
 */
async function executeCheckPrice(args) {
  const productName = args.product || "";
  const ragContext = await ragRetriever.retrieveProductsByName(productName);

  if (!ragContext.success || ragContext.products.length === 0) {
    return {
      prices: [],
      message: productName
        ? `Không tìm thấy giá cho "${productName}".`
        : "Vui lòng chỉ định tên sản phẩm.",
    };
  }

  return {
    prices: ragContext.products.map((p) => ({
      name: p.metadata.name,
      price: p.metadata.price,
      category: p.metadata.category,
    })),
    count: ragContext.products.length,
    product: productName,
  };
}

/**
 * Get drink recommendations
 */
async function executeRecommendDrinks(args) {
  const preferences = args.preferences || [];
  const preferenceStr = preferences.join(", ") || "any";

  // Use product agent to get recommendations
  const tools = productAgent.getTools();
  const recommendTool = tools.find(
    (t) => t.name === "get_product_recommendations"
  );

  if (!recommendTool) {
    return {
      recommendations: [],
      message: "Không thể lấy gợi ý hiện tại.",
    };
  }

  try {
    const result = await recommendTool.execute({
      category: preferences.length > 0 ? preferences[0] : "",
      limit: 5,
    });

    return {
      recommendations: result.products || [],
      preferences,
      message: `Dựa trên sở thích của bạn (${preferenceStr}), đây là gợi ý của tôi:`,
    };
  } catch (error) {
    return {
      recommendations: [],
      preferences,
      message: "Không thể lấy gợi ý. Vui lòng thử lại sau.",
    };
  }
}

/**
 * Check product availability
 */
async function executeCheckAvailability(args) {
  const productName = args.product || "";
  const ragContext = await ragRetriever.retrieveProductsByName(productName);

  if (!ragContext.success || ragContext.products.length === 0) {
    return {
      availability: [],
      message: productName
        ? `Không tìm thấy sản phẩm "${productName}".`
        : "Vui lòng chỉ định tên sản phẩm.",
    };
  }

  return {
    availability: ragContext.products.map((p) => ({
      name: p.metadata.name,
      inStock: p.metadata.available,
      status: p.metadata.available ? "Còn hàng" : "Hết hàng",
    })),
    count: ragContext.products.length,
    product: productName,
  };
}

/**
 * Search products by price range
 */
async function executeSearchByPrice(args) {
  const maxPrice = parseInt(args.max_price) || 100000;
  const minPrice = parseInt(args.min_price) || 0;

  // Direct database query
  const Product = require("../../models/Product");
  
  try {
    const products = await Product.find({
      price: { $gte: minPrice, $lte: maxPrice },
      available: true
    }).select("name price category description").limit(20);

    if (products.length === 0) {
      return {
        products: [],
        message: `Không tìm thấy sản phẩm trong khoảng giá ${minPrice.toLocaleString("vi-VN")}₫ - ${maxPrice.toLocaleString("vi-VN")}₫.`
      };
    }

    return {
      products: products.map(p => ({
        name: p.name,
        price: p.price,
        category: p.category,
        description: p.description
      })),
      count: products.length,
      priceRange: { min: minPrice, max: maxPrice }
    };
  } catch (error) {
    logger.error("[Tool] Search by price error:", error);
    return {
      products: [],
      message: "Lỗi khi tìm kiếm sản phẩm theo giá."
    };
  }
}

/**
 * Format tool result into user-friendly message
 */
function formatToolResult(tool, result) {
  switch (tool) {
    case "check_promotions":
      if (result.promotions.length === 0) {
        return "Hiện tại không có chương trình khuyến mãi nào.";
      }
      return `Chúng tôi có ${
        result.promotions.length
      } chương trình khuyến mãi:\n${result.promotions
        .map(
          (p) =>
            `• **${p.code}**: Giảm ${p.discount}${
              p.type === "percentage" ? "%" : "₫"
            }`
        )
        .join("\n")}`;

    case "get_product_info":
      if (result.products.length === 0) {
        return result.message || "Không tìm thấy sản phẩm.";
      }
      return `Tìm thấy ${result.products.length} sản phẩm:\n${result.products
        .map(
          (p) =>
            `• **${p.name}** (${p.category}): ${p.price.toLocaleString(
              "vi-VN"
            )}₫ - ${p.available ? "Còn hàng" : "Hết hàng"}`
        )
        .join("\n")}`;

    case "check_price":
      if (result.prices.length === 0) {
        return result.message || "Không tìm thấy giá.";
      }
      return `Bảng giá:\n${result.prices
        .map((p) => `• **${p.name}**: ${p.price.toLocaleString("vi-VN")}₫`)
        .join("\n")}`;

    case "recommend_drinks":
      if (result.recommendations.length === 0) {
        return "Hiện tại không có gợi ý nào.";
      }
      return `${result.message}\n${result.recommendations
        .map((r) => `• ${r.name}: ${r.description || ""}`)
        .join("\n")}`;

    case "check_availability":
      if (result.availability.length === 0) {
        return result.message || "Không tìm thấy sản phẩm.";
      }
      return `Tình trạng hàng:\n${result.availability
        .map((a) => `• **${a.name}**: ${a.status}`)
        .join("\n")}`;

    case "search_by_price":
      if (result.products.length === 0) {
        return result.message || "Không tìm thấy sản phẩm.";
      }
      const { min, max } = result.priceRange;
      return `Tìm thấy ${result.products.length} sản phẩm trong khoảng giá ${min.toLocaleString("vi-VN")}₫ - ${max.toLocaleString("vi-VN")}₫:\n${result.products
        .map(
          (p) =>
            `• **${p.name}** (${p.category}): ${p.price.toLocaleString(
              "vi-VN"
            )}₫`
        )
        .join("\n")}`;

    default:
      return "Đã xử lý yêu cầu.";
  }
}

module.exports = {
  executeTool,
  formatToolResult,
};
