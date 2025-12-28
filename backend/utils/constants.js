const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

const ERROR_MESSAGES = {
  PRODUCT_NOT_FOUND: "Product not found",
  SEARCH_QUERY_REQUIRED: "Search query is required",
  INVALID_INPUT: "Invalid input",
  PRODUCT_ID_REQUIRED: "Product ID is required",
  INVALID_QUANTITY: "Quantity must be between 1 and 100",
  REQUIRED_FIELD: "Required field is missing",
  PAYMENT_FAILED: "Payment failed",
  INTERNAL_ERROR: "Internal server error",
  ORDER_NOT_FOUND: "Order not found",
  UNAUTHORIZED: "Unauthorized",
  INVALID_STATUS: "Invalid order status",
  NOT_FOUND: "Resource not found",
  ALREADY_EXISTS: "already exists",
  TOKEN_INVALID: "Invalid token",
  TOKEN_EXPIRED: "Token expired",
  TOO_MANY_REQUESTS: "Too many requests",
  FORBIDDEN: "Forbidden",
};

const SUCCESS_MESSAGES = {
  PRODUCT_CREATED: "Product created",
  PRODUCT_UPDATED: "Product updated",
  PAYMENT_SUCCESS: "Payment created successfully",
  ORDER_CREATED: "Order created",
  ORDER_UPDATED: "Order updated",
};

const USER_ROLES = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  STAFF: "Staff",
  CUSTOMER: "User",
};

const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPING: "shipping",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const BUSINESS_RULES = {
  MIN_ORDER_AMOUNT: 1000,
};

module.exports = {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  USER_ROLES,
  ORDER_STATUS,
  BUSINESS_RULES,
};
