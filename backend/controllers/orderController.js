const { validationResult } = require("express-validator");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const User = require("../models/User");
const dayjs = require("dayjs");
const mongoose = require("mongoose");
const { escapeRegex } = require("../utils/sanitize");
const createLogger = require("../utils/logger");
const logger = createLogger("OrderController");
const orderService = require("../services/orderService");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} = require("../utils/constants");

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  logger.info("Creating new order", { userId: req.user?._id });

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const order = await orderService.createOrder(req.body, req.user?._id);

    logger.info("Order created successfully", {
      orderId: order?.orderId,
      userId: req.user?._id,
    });

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: SUCCESS_MESSAGES.ORDER_CREATED,
      data: order,
    });
  } catch (error) {
    logger.error("Error creating order", {
      error: error.message,
      userId: req.user?._id,
    });
    next(error);
  }
};

// @desc    Get orders (all for admin, user's own for customers)
// @route   GET /api/orders?email=user@example.com
// @access  Private
const getOrders = async (req, res, next) => {
  try {
    const result = await orderService.getOrders(req.query, req.user);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result.orders,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.error("Error fetching orders", {
      error: error.message,
      userId: req.user?._id,
    });
    next(error);
  }
};

// @desc    Get single order by orderId
// @route   GET /api/orders/:orderId
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const orderId = req.params.orderId || req.params.id;
    const order = await orderService.getOrderById(orderId, req.user);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: order,
    });
  } catch (error) {
    if (error.message === ERROR_MESSAGES.ORDER_NOT_FOUND) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === ERROR_MESSAGES.UNAUTHORIZED) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Cancel order
// @route   PUT /api/orders/:orderId/cancel
// @access  Private (user can only cancel their own orders)
const cancelOrder = async (req, res, next) => {
  try {
    const orderId = req.params.orderId || req.params.id;

    // Get the order
    const order = await Order.findOne({ orderId });

    if (!order) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: ERROR_MESSAGES.ORDER_NOT_FOUND,
      });
    }

    // Check if user owns this order (unless admin)
    const isAdmin = ["admin", "manager", "staff"].includes(
      req.user?.role?.toLowerCase()
    );
    if (
      !isAdmin &&
      order.userId &&
      order.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    // Check if order can be cancelled
    if (order.status === "completed") {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Cannot cancel completed orders",
      });
    }

    if (order.status === "cancelled") {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Order is already cancelled",
      });
    }

    // Only allow cancellation for pending and confirmed orders
    if (!["pending", "confirmed"].includes(order.status)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Order cannot be cancelled at this stage",
      });
    }

    // Update order status to cancelled
    order.status = "cancelled";
    await order.save();

    logger.info("Order cancelled", {
      orderId,
      userId: req.user._id,
      previousStatus: order.status,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    logger.error("Order cancellation error", {
      error: error.message,
      orderId: req.params.orderId || req.params.id,
    });
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:orderId/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const orderId = req.params.orderId || req.params.id;

    // ENHANCEMENT: Validate status transitions
    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipping",
      "completed",
      "cancelled",
    ];
    if (!status || !validStatuses.includes(status)) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    // Get existing order to check current status
    const existingOrder = await Order.findOne({ orderId });
    if (!existingOrder) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: ERROR_MESSAGES.ORDER_NOT_FOUND,
      });
    }

    // ENHANCEMENT: Prevent invalid status transitions
    const currentStatus = existingOrder.status;

    // Cannot change status of completed or cancelled orders
    if (currentStatus === "completed" && status !== "completed") {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Cannot change status of completed orders",
      });
    }

    if (currentStatus === "cancelled" && status !== "cancelled") {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Cannot change status of cancelled orders",
      });
    }

    const order = await orderService.updateOrderStatus(
      orderId,
      status,
      req.user
    );

    logger.info("Order status updated", {
      orderId,
      previousStatus: currentStatus,
      newStatus: status,
      adminId: req.user._id,
      adminEmail: req.user.email,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: SUCCESS_MESSAGES.ORDER_UPDATED,
      data: order,
    });
  } catch (error) {
    logger.error("Order status update error", {
      error: error.message,
      orderId: req.params.orderId || req.params.id,
    });
    if (
      error.message === ERROR_MESSAGES.INVALID_STATUS ||
      error.message.includes("Invalid status")
    ) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === ERROR_MESSAGES.ORDER_NOT_FOUND) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (admin, manager, staff)
const getDashboardStats = async (req, res, next) => {
  try {
    const {
      ORDER_STATUS: { PENDING, COMPLETED, SHIPPING, PROCESSING },
      USER_ROLES: { CUSTOMER },
    } = require("../utils/constants");

    const [
      totalProducts,
      totalOrders,
      pendingOrders,
      totalUsers,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: PENDING }),
      User.countDocuments({ role: CUSTOMER }),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("userId", "name email"),
    ]);

    // Calculate total revenue
    const revenueResult = await Order.aggregate([
      { $match: { status: { $in: [COMPLETED, SHIPPING, PROCESSING] } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: {
        totalProducts,
        totalOrders,
        totalRevenue,
        pendingOrders,
        totalUsers,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get revenue time series for charts
// @route   GET /api/orders/admin/revenue?from=ISO&to=ISO
// @access  Private (admin, manager, staff)
const getRevenueSeries = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(from) : new Date(dayjs().startOf("month"));
    const end = to ? new Date(to) : new Date(dayjs().endOf("month"));

    // Group revenue by day for completed/processing/shipping orders
    const series = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: { $in: ["completed", "shipping", "processing"] },
        },
      },
      {
        $group: {
          _id: {
            y: { $year: "$createdAt" },
            m: { $month: "$createdAt" },
            d: { $dayOfMonth: "$createdAt" },
          },
          total: { $sum: "$total" },
        },
      },
      {
        $project: {
          _id: 0,
          date: {
            $dateFromParts: {
              year: "$_id.y",
              month: "$_id.m",
              day: "$_id.d",
            },
          },
          total: 1,
        },
      },
      { $sort: { date: 1 } },
    ]);

    res.status(200).json({ success: true, data: series });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm MoMo order (upsert by momoOrderId/transId)
// @route   POST /api/orders/momo/confirm
// @access  Public (optional auth attaches userId)
const confirmMomoOrder = async (req, res, next) => {
  try {
    logger.info("MoMo order confirmation received", {
      momoOrderId: req.body?.momoOrderId,
      momoTransactionId: req.body?.momoTransactionId,
      userId: req.user?._id,
      hasOrderData: !!req.body?.orderData,
    });

    const {
      orderData = {},
      momoOrderId,
      momoTransactionId,
      amount,
    } = req.body || {};

    if (!momoOrderId && !momoTransactionId) {
      logger.error("MoMo confirm missing identifiers");
      return res.status(400).json({
        success: false,
        message: "Missing MoMo identifiers",
      });
    }

    // Build items and totals (fallback-safe)
    const items = Array.isArray(orderData.items) ? orderData.items : [];
    const email = orderData.email;
    const phone = orderData.phone;
    const shippingAddress = orderData.shippingAddress;

    // Validate required fields
    if (!email || !phone) {
      logger.error("MoMo confirm missing email or phone");
      return res.status(400).json({
        success: false,
        message: "Missing required fields: email and phone",
      });
    }

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
      logger.error("MoMo confirm invalid shipping address");
      return res.status(400).json({
        success: false,
        message: "Missing required shipping address",
      });
    }

    if (items.length === 0) {
      logger.error("MoMo confirm no items in order");
      return res.status(400).json({
        success: false,
        message: "Order must have at least one item",
      });
    }

    // Compute subtotal from provided items if not present
    let subtotal = Number(orderData.subtotal) || 0;
    if (!subtotal && items.length) {
      subtotal = items.reduce(
        (sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1),
        0
      );
    }
    const shippingFee = Number(orderData.shippingFee) || 0;
    const tax = Number(orderData.tax) || 0;
    const discount = Number(orderData.discount) || 0;
    const total =
      Number(orderData.total) ||
      Number(amount) ||
      subtotal + shippingFee + tax - discount;

    const userId = req.user?._id || orderData.userId || null;

    logger.info("Processing MoMo order", {
      userId,
      email,
      itemCount: items.length,
      total,
    });

    // Upsert by momoOrderId or momoTransactionId
    const filter = momoOrderId ? { momoOrderId } : { momoTransactionId };

    // Check if order already exists
    let existingOrder = await Order.findOne(filter);

    if (existingOrder) {
      logger.info("MoMo order already exists", {
        orderId: existingOrder.orderId,
        status: existingOrder.status,
      });
      return res.status(200).json({
        success: true,
        message: "MoMo order already confirmed",
        data: existingOrder,
      });
    }

    // Create new order
    const orderDoc = {
      userId,
      email,
      phone,
      items: items.map((it) => ({
        productId: it.productId || null,
        name: it.name || "Product",
        price: Number(it.price) || 0,
        quantity: Number(it.quantity) || 1,
        size: it.size,
        toppings: it.toppings || [],
        sugar: it.sugar,
        ice: it.ice,
        image: it.image,
      })),
      subtotal,
      discount,
      promotionCode: orderData.promotionCode || null,
      tax,
      shippingFee,
      total,
      shippingAddress,
      paymentMethod: "momo",
      paymentStatus: "paid",
      status: "pending",
      momoTransactionId: momoTransactionId || null,
      momoOrderId: momoOrderId || null,
      notes: orderData.notes || "",
    };

    const order = await Order.create(orderDoc);
    logger.info("MoMo order created successfully", {
      orderId: order.orderId,
      _id: order._id,
    });

    return res.status(201).json({
      success: true,
      message: "MoMo order confirmed",
      data: order,
    });
  } catch (error) {
    logger.error("MoMo order confirmation error", {
      error: error.message,
    });
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
  getDashboardStats,
  getRevenueSeries,
  confirmMomoOrder,
};
