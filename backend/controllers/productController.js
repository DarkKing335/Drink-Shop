const { validationResult } = require("express-validator");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Review = require("../models/Review");
const path = require("path");
const fs = require("fs");
const { buildSafeRegex } = require("../utils/queryUtils");
const productService = require("../services/productService");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} = require("../utils/constants");
const createLogger = require("../utils/logger");
const logger = createLogger("ProductController");

// Helper function to escape regex special characters
const escapeRegex = (text) => {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
};

// @desc    Get all products (with optional category/search/inStock/price + pagination)
// @route   GET /api/products?category=coffee&q=...&inStock=true&minPrice=10000&maxPrice=50000&page=1&limit=10
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      q,
      inStock,
      minPrice,
      maxPrice,
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};
    
    // Exclude soft-deleted products
    query.deletedAt = null;
    
    if (category) query.category = category;
    if (inStock !== undefined) query.inStock = inStock === "true";
    if (q) {
      const searchRegex = new RegExp(escapeRegex(q), "i");
      query.name = searchRegex;
    }
    
    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined) query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) query.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limit),
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const product = await productService.getProductById(req.params.id);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: product,
    });
  } catch (error) {
    if (error.message === ERROR_MESSAGES.PRODUCT_NOT_FOUND) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Search products
// @route   GET /api/search?q=coffee&page=1&limit=20
// @access  Public
const searchProducts = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    if (!q || q.trim() === "") {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.SEARCH_QUERY_REQUIRED,
      });
    }

    const result = await productService.getProducts(
      { q },
      { page: parseInt(page), limit: parseInt(limit) }
    );

    res.status(HTTP_STATUS.OK).json({
      success: true,
      count: result.products.length,
      total: result.pagination.total,
      page: result.pagination.page,
      pages: result.pagination.pages,
      query: q,
      data: result.products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const productData = { ...req.body };

    // Parse JSON strings for arrays
    if (productData.sizes && typeof productData.sizes === "string") {
      try {
        productData.sizes = JSON.parse(productData.sizes);
      } catch (e) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: "Invalid sizes format",
        });
      }
    }

    if (productData.toppings && typeof productData.toppings === "string") {
      try {
        productData.toppings = JSON.parse(productData.toppings);
      } catch (e) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: "Invalid toppings format",
        });
      }
    }

    // Handle image upload
    if (req.file) {
      productData.image = `/uploads/${req.file.filename}`;
    }

    const product = await productService.createProduct(productData, req.user);

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: SUCCESS_MESSAGES.PRODUCT_CREATED,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
  try {
    const updateData = { ...req.body };

    // ENHANCEMENT: Validate product name
    if (updateData.name !== undefined && (!updateData.name || !updateData.name.trim())) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Product name cannot be empty",
      });
    }

    // ENHANCEMENT: Validate price
    if (updateData.price !== undefined) {
      const price = Number(updateData.price);
      if (isNaN(price) || price <= 0) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: "Price must be greater than 0",
        });
      }
      updateData.price = price;
    }

    // Parse JSON strings for arrays
    if (updateData.sizes && typeof updateData.sizes === "string") {
      try {
        updateData.sizes = JSON.parse(updateData.sizes);
      } catch (e) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: "Invalid sizes format",
        });
      }
    }

    if (updateData.toppings && typeof updateData.toppings === "string") {
      try {
        updateData.toppings = JSON.parse(updateData.toppings);
      } catch (e) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: "Invalid toppings format",
        });
      }
    }

    // ENHANCEMENT: Handle image upload and cleanup old image
    if (req.file) {
      // Get existing product to access old image
      const existingProduct = await Product.findById(req.params.id);
      if (existingProduct && existingProduct.image) {
        const oldImagePath = path.join(__dirname, "..", existingProduct.image.startsWith("/") ? existingProduct.image.slice(1) : existingProduct.image);
        if (fs.existsSync(oldImagePath)) {
          try {
            fs.unlinkSync(oldImagePath);
            logger.info("Old product image deleted", { productId: req.params.id, oldImage: existingProduct.image });
          } catch (err) {
            logger.warn("Failed to delete old product image", { error: err.message });
          }
        }
      }
      updateData.image = `/uploads/${req.file.filename}`;
    }

    const product = await productService.updateProduct(
      req.params.id,
      updateData,
      req.user
    );

    logger.info("Product updated successfully", { productId: product._id, admin: req.user.email });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: SUCCESS_MESSAGES.PRODUCT_UPDATED,
      data: product,
    });
  } catch (error) {
    logger.error("Product update error", { error: error.message, productId: req.params.id });
    if (error.message === ERROR_MESSAGES.PRODUCT_NOT_FOUND) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
  try {
    logger.info("🗑️  DELETE request received:", {
      productId: req.params.id,
      user: req.user?.email,
      role: req.user?.role,
    });

    // Check if user exists and has permission
    if (!req.user) {
      logger.warn("❌ No user in request");
      return res.status(401).json({
        success: false,
        message: "Unauthorized - No user found",
      });
    }

    if (!["admin", "manager"].includes(req.user.role.toLowerCase())) {
      logger.warn("❌ User lacks permission:", req.user.role);
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xóa sản phẩm",
      });
    }
    logger.info("✅ User authorized, calling service...");
    const deletedProduct = await productService.deleteProduct(
      req.params.id,
      req.user
    );

    logger.info("✅ Product deleted successfully:", {
      productId: deletedProduct._id,
      name: deletedProduct.name,
    });

    res.status(200).json({
      success: true,
      message: "Đã xóa sản phẩm thành công",
      data: deletedProduct,
    });
  } catch (error) {
    logger.error("❌ Error in deleteProduct controller:", {
      error: error.message,
      stack: error.stack,
    });

    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sản phẩm",
      });
    }

    if (error.message === "Product has already been deleted") {
      return res.status(400).json({
        success: false,
        message: "Sản phẩm đã được xóa trước đó",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi khi xóa sản phẩm",
      error: error.message,
    });
  }
};

// @desc    Get product reviews
// @route   GET /api/products/:id/reviews
// @access  Public
const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ productId: req.params.id })
      .populate("userId", "name avatar")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
const addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    if (!rating) {
      return res.status(400).json({
        success: false,
        message: "Rating is required",
      });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const review = await Review.create({
      productId: req.params.id,
      userId: req.user._id,
      rating,
      comment,
    });

    const populatedReview = await Review.findById(review._id).populate(
      "userId",
      "name avatar"
    );

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      data: populatedReview,
    });
  } catch (error) {
    // Handle duplicate review
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  searchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductReviews,
  addReview,
};

// @desc    Get top-selling products by quantity/revenue
// @route   GET /api/products/admin/top?limit=5
// @access  Private (admin, manager, staff)
async function getTopProducts(req, res, next) {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
    const { from, to } = req.query;

    let dateFilter = {};
    if (from) {
      const fromDate = new Date(from);
      if (!isNaN(fromDate)) {
        dateFilter.$gte = fromDate;
      }
    }
    if (to) {
      const toDate = new Date(to);
      if (!isNaN(toDate)) {
        dateFilter.$lte = toDate;
      }
    }

    const pipeline = [
      {
        $match: {
          status: { $in: ["processing", "shipping", "completed"] },
          ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          sold: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          anyName: { $first: "$items.name" },
        },
      },
      { $sort: { sold: -1, revenue: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          productId: { $ifNull: ["$product._id", "$_id"] },
          name: { $ifNull: ["$product.name", "$anyName"] },
          image: "$product.image",
          sold: 1,
          revenue: 1,
        },
      },
    ];

    const results = await Order.aggregate(pipeline);

    return res.status(200).json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
}

module.exports.getTopProducts = getTopProducts;
