const { validationResult } = require("express-validator");
const Promotion = require("../models/Promotion");
const path = require("path");
const fs = require("fs");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} = require("../utils/constants");

// @desc    Get all active promotions
// @route   GET /api/promotions
// @access  Public
const getPromotions = async (req, res, next) => {
  try {
    const promotions = await Promotion.find({
      active: true,
      endDate: { $gte: new Date() },
    }).sort({ createdAt: -1 });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      count: promotions.length,
      data: promotions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new promotion
// @route   POST /api/promotions
// @access  Private/Admin
const createPromotion = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    // Validate discount constraints
    const { discount, discountType, maxDiscount } = req.body;

    if (discountType === "percentage" && (discount < 0 || discount > 100)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: "Percentage discount must be between 0 and 100",
      });
    }

    if (discountType === "fixed" && discount < 0) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: "Fixed discount cannot be negative",
      });
    }

    if (maxDiscount && maxDiscount < 0) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: "Maximum discount cannot be negative",
      });
    }

    const promotionData = {
      title: req.body.title,
      description: req.body.description,
      code: req.body.code,
      discount: req.body.discount,
      discountType: req.body.discountType || "percentage",
      startDate: req.body.startDate || new Date(),
      endDate: req.body.endDate,
      active: req.body.active !== undefined ? req.body.active : true,
      minOrderAmount: req.body.minOrderAmount || 0,
      maxDiscount: req.body.maxDiscount,
      usageLimit: req.body.usageLimit,
    };

    // Handle image upload
    if (req.file) {
      promotionData.image = `/uploads/${req.file.filename}`;
    }

    const promotion = await Promotion.create(promotionData);

    res.status(201).json({
      success: true,
      message: "Promotion created successfully",
      data: promotion,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update promotion
// @route   PUT /api/promotions/:id
// @access  Private/Admin
const updatePromotion = async (req, res, next) => {
  try {
    const createLogger = require("../utils/logger");
    const logger = createLogger("PromotionController");

    let promotion = await Promotion.findById(req.params.id);

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: "Promotion not found",
      });
    }

    const updateData = { ...req.body };

    // ENHANCEMENT: Validate date range if dates are being updated
    if (updateData.startDate || updateData.endDate) {
      const startDate = updateData.startDate ? new Date(updateData.startDate) : promotion.startDate;
      const endDate = updateData.endDate ? new Date(updateData.endDate) : promotion.endDate;

      if (startDate >= endDate) {
        return res.status(400).json({
          success: false,
          message: "End date must be after start date",
        });
      }
    }

    // Validate discount constraints if discount fields are being updated
    if (
      updateData.discount !== undefined ||
      updateData.discountType !== undefined
    ) {
      const discountType = updateData.discountType || promotion.discountType;
      const discount =
        updateData.discount !== undefined
          ? updateData.discount
          : promotion.discount;

      if (discountType === "percentage" && (discount < 0 || discount > 100)) {
        return res.status(400).json({
          success: false,
          message: "Percentage discount must be between 0 and 100",
        });
      }

      if (discountType === "fixed" && discount < 0) {
        return res.status(400).json({
          success: false,
          message: "Fixed discount cannot be negative",
        });
      }
    }

    if (updateData.maxDiscount && updateData.maxDiscount < 0) {
      return res.status(400).json({
        success: false,
        message: "Maximum discount cannot be negative",
      });
    }

    // Handle image upload
    if (req.file) {
      // Delete old image (normalize leading slash)
      if (promotion.image) {
        const img = promotion.image.startsWith("/")
          ? promotion.image.slice(1)
          : promotion.image;
        const oldPath = path.join(__dirname, "..", img);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.image = `/uploads/${req.file.filename}`;
    }

    promotion = await Promotion.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    logger.info("Promotion updated", { promotionId: promotion._id, admin: req.user?.email });

    res.status(200).json({
      success: true,
      message: "Promotion updated successfully",
      data: promotion,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete promotion
// @route   DELETE /api/promotions/:id
// @access  Private/Admin
const deletePromotion = async (req, res, next) => {
  try {
    const promotion = await Promotion.findById(req.params.id);

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: "Promotion not found",
      });
    }

    // Delete image file
    if (promotion.image) {
      const img = promotion.image.startsWith("/")
        ? promotion.image.slice(1)
        : promotion.image;
      const imagePath = path.join(__dirname, "..", img);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await promotion.deleteOne();

    res.status(200).json({
      success: true,
      message: "Promotion deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate promotion code
// @route   POST /api/promotions/validate
// @access  Private
const validatePromotionCode = async (req, res, next) => {
  try {
    const { code, orderAmount } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Promotion code is required",
      });
    }

    if (!orderAmount || orderAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid order amount is required",
      });
    }

    const promotion = await Promotion.findOne({
      code: code.toUpperCase(),
      active: true,
      startDate: { $lte: new Date() },
      endDate: { $gte: new Date() },
    });

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired promotion code",
      });
    }

    // Check minimum order amount
    if (orderAmount < promotion.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ${promotion.minOrderAmount.toLocaleString()} VND`,
      });
    }

    // Check usage limit
    if (promotion.usageLimit && promotion.usageCount >= promotion.usageLimit) {
      return res.status(400).json({
        success: false,
        message: "This promotion code has reached its usage limit",
      });
    }

    // Calculate discount
    let discountAmount = 0;
    if (promotion.discountType === "percentage") {
      discountAmount = (orderAmount * promotion.discount) / 100;
      if (promotion.maxDiscount && discountAmount > promotion.maxDiscount) {
        discountAmount = promotion.maxDiscount;
      }
    } else {
      discountAmount = promotion.discount;
    }

    res.status(200).json({
      success: true,
      data: {
        code: promotion.code,
        discountAmount,
        promotion: {
          title: promotion.title,
          description: promotion.description,
          discountType: promotion.discountType,
          discount: promotion.discount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  validatePromotionCode,
};
