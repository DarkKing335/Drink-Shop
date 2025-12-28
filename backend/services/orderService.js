const Order = require("../models/Order");
const mongoose = require("mongoose");
const {
  ERROR_MESSAGES,
  USER_ROLES,
  ORDER_STATUS,
} = require("../utils/constants");

const isStaff = (user) =>
  user &&
  [USER_ROLES.ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF].includes(user.role);

const normalizeOrderIdQuery = (orderId) => {
  // If orderId looks like a valid ObjectId (24 hex chars), search by _id
  // Otherwise, search by the orderId field (our custom order ID like ORD-XXX)
  if (mongoose.Types.ObjectId.isValid(orderId) && orderId.length === 24) {
    return { $or: [{ orderId }, { _id: orderId }] };
  }
  // For custom order IDs (like ORD-MJOCJEXA4BVR), only search by orderId field
  return { orderId };
};

async function createOrder(data, userId = null) {
  const {
    items,
    email,
    phone,
    shippingAddress,
    subtotal,
    total,
    discount = 0,
    promotionCode = null,
    tax = 0,
    shippingFee = 0,
    paymentMethod = "cod",
    paymentStatus = "pending",
    notes = "",
  } = data || {};

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(ERROR_MESSAGES.INVALID_INPUT);
  }

  if (!email || !phone || !shippingAddress?.street || !shippingAddress?.city) {
    throw new Error(ERROR_MESSAGES.INVALID_INPUT);
  }

  const order = await Order.create({
    userId,
    items: items.map((item) => ({
      productId: item.productId || null,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      size: item.size,
      toppings: item.toppings || [],
      sugar: item.sugar,
      ice: item.ice,
      image: item.image,
    })),
    email,
    phone,
    shippingAddress,
    subtotal,
    discount,
    promotionCode,
    tax,
    shippingFee,
    total,
    paymentMethod,
    paymentStatus,
    status: ORDER_STATUS.PENDING,
    notes,
  });

  return order;
}

async function getOrders(query = {}, user) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};

  if (query.status && query.status !== "all") {
    filter.status = query.status;
  }

  if (query.email) {
    filter.email = query.email;
  }

  // IMPORTANT: Distinguish between user order history vs admin order management
  // If query.forAdmin is true, staff can see all orders (for AdminOrders page)
  // Otherwise, everyone (including staff) only sees their own orders (for OrderHistoryPage)

  const isAdminQuery = query.forAdmin === "true" || query.forAdmin === true;

  if (isAdminQuery && isStaff(user)) {
    // Admin/Staff viewing all orders (AdminOrders page)
    // No userId filter - they can see everything
  } else {
    // Regular user OR staff viewing their OWN orders (OrderHistoryPage)
    if (user?._id) {
      filter.userId = user._id;
    } else if (query.email) {
      filter.email = query.email;
    } else {
      throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
    }
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
}

async function getOrderById(orderId, user) {
  const order = await Order.findOne(normalizeOrderIdQuery(orderId)).lean();
  if (!order) {
    throw new Error(ERROR_MESSAGES.ORDER_NOT_FOUND);
  }

  // Allow access if:
  // 1. User is staff (admin/manager/staff)
  // 2. User is the order owner (userId matches)
  // 3. User email matches order email (for guest checkout/unauthenticated access)
  const isOwner = order.userId?.toString() === user?._id?.toString();
  const isEmailMatch = user?.email && order.email === user.email;

  if (!isStaff(user) && !isOwner && !isEmailMatch) {
    throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
  }

  return order;
}

async function updateOrderStatus(orderId, status, user) {
  if (!isStaff(user)) {
    throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
  }

  const allowedStatuses = Object.values(ORDER_STATUS);
  if (!allowedStatuses.includes(status)) {
    throw new Error(ERROR_MESSAGES.INVALID_STATUS);
  }

  const order = await Order.findOne(normalizeOrderIdQuery(orderId));
  if (!order) {
    throw new Error(ERROR_MESSAGES.ORDER_NOT_FOUND);
  }

  order.status = status;

  // Auto mark as paid when completed for non-COD payments
  if (
    status === ORDER_STATUS.COMPLETED &&
    order.paymentMethod !== "cod" &&
    order.paymentStatus !== "paid"
  ) {
    order.paymentStatus = "paid";
  }

  await order.save();
  return order.toObject();
}

// Alias for admin listing
async function listOrders(query, user) {
  return getOrders(query, user);
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  listOrders,
};
