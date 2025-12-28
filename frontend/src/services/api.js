import axios from "axios";
import createLogger from "../utils/logger";

const logger = createLogger("API");

// Base URL from environment or default to localhost
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5002/api";

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10 seconds
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    logger.debug("Request:", config.method.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    logger.error("Request error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
apiClient.interceptors.response.use(
  (response) => {
    logger.debug("Response:", response.status, response.config.url);
    return response.data; // Return only data portion
  },
  (error) => {
    if (error.response) {
      logger.error(
        "Response error:",
        error.response.status,
        error.response.data
      );

      // Handle 401 Unauthorized - Logout user
      if (error.response.status === 401) {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user_id");
        window.location.href = "/login";
      }
    } else if (error.request) {
      logger.error("No response received:", error.request);
    } else {
      logger.error("Request setup error:", error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Helper function to construct full asset URL
 */
export const assetUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${API_BASE_URL.replace("/api", "")}${path}`;
};

// =============================================================================
// PRODUCTS API
// =============================================================================
export const productsApi = {
  /**
   * Get all products with optional filters
   * @param {Object} params - Query parameters (category, limit, page, etc.)
   */
  getProducts: async (params = {}) => {
    const response = await apiClient.get("/products", { params });
    return response;
  },

  /**
   * Get single product by ID
   */
  getProductById: async (id) => {
    const response = await apiClient.get(`/products/${id}`);
    return response;
  },

  /**
   * Search products by keyword
   */
  searchProducts: async (query) => {
    const response = await apiClient.get("/search", { params: { q: query } });
    return response;
  },

  /**
   * Get product reviews
   */
  getProductReviews: async (productId) => {
    const response = await apiClient.get(`/products/${productId}/reviews`);
    return response;
  },

  /**
   * Add product review (authenticated)
   */
  addReview: async (productId, reviewData) => {
    const response = await apiClient.post(
      `/products/${productId}/reviews`,
      reviewData
    );
    return response;
  },

  /**
   * Create new product (Admin only)
   */
  createProduct: async (productData) => {
    const response = await apiClient.post("/admin/products", productData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response;
  },

  /**
   * Update product (Admin only)
   */
  updateProduct: async (productId, productData) => {
    const response = await apiClient.put(
      `/admin/products/${productId}`,
      productData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response;
  },

  /**
   * Delete product (Admin only)
   */
  deleteProduct: async (productId) => {
    const response = await apiClient.delete(`/admin/products/${productId}`);
    return response;
  },
};

// =============================================================================
// AUTH API
// =============================================================================
export const authApi = {
  /**
   * User login
   */
  login: async (email, password) => {
    const response = await apiClient.post("/users/login", { email, password });
    // axios response is in response.data, which our interceptor returns directly
    if (response.success && response.token) {
      localStorage.setItem("auth_token", response.token);
      localStorage.setItem("user_id", response.data._id || response.data.id);

      // Construct full avatar URL if avatar exists
      let avatarUrl = null;
      if (response.data.avatar) {
        avatarUrl = response.data.avatar.startsWith("http")
          ? response.data.avatar
          : `${API_BASE_URL.replace("/api", "")}${response.data.avatar}`;
      }

      // Store complete user data for role checking
      localStorage.setItem(
        "user_data",
        JSON.stringify({
          id: response.data._id || response.data.id,
          name: response.data.name,
          email: response.data.email,
          role: response.data.role,
          avatar: avatarUrl,
        })
      );

      // Dispatch login event to trigger UI updates
      window.dispatchEvent(new CustomEvent("user-logged-in"));
      logger.info("User logged in, dispatched user-logged-in event");
    }
    return response;
  },

  /**
   * User registration
   */
  register: async (userData) => {
    const response = await apiClient.post("/users/register", userData);
    if (response.success && response.token) {
      // Token is at root level, not inside data object
      localStorage.setItem("auth_token", response.token);
      localStorage.setItem("user_id", response.data._id || response.data.id);

      // Construct full avatar URL if avatar exists
      let avatarUrl = null;
      if (response.data.avatar) {
        avatarUrl = response.data.avatar.startsWith("http")
          ? response.data.avatar
          : `${API_BASE_URL.replace("/api", "")}${response.data.avatar}`;
      }

      // Store complete user data for role checking
      localStorage.setItem(
        "user_data",
        JSON.stringify({
          id: response.data._id || response.data.id,
          name: response.data.name,
          email: response.data.email,
          role: response.data.role,
          avatar: avatarUrl,
        })
      );

      // Dispatch login event to trigger UI updates
      window.dispatchEvent(new CustomEvent("user-logged-in"));
      logger.info("User registered, dispatched user-logged-in event");
    }
    return response;
  },

  /**
   * User logout
   */
  logout: () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_id");
    localStorage.removeItem("user_data");
    window.location.href = "/";
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: () => {
    return !!localStorage.getItem("auth_token");
  },

  /**
   * Get current user data from localStorage
   * @returns {Object|null} User data or null if not found
   */
  getCurrentUser: () => {
    try {
      const userData = localStorage.getItem("user_data");
      if (userData) {
        return JSON.parse(userData);
      }
      return null;
    } catch (error) {
      logger.error("Error parsing user data from localStorage:", error);
      return null;
    }
  },

  /**
   * Get current user profile
   */
  getProfile: async () => {
    const response = await apiClient.get("/users/me");
    return response;
  },

  /**
   * Update user profile
   * @param {object} profileData - Profile data to update (name, email, phone, etc.)
   */
  updateProfile: async (profileData) => {
    try {
      const response = await apiClient.put("/users/me", profileData);
      logger.info("Profile updated successfully");
      return response;
    } catch (error) {
      logger.error(
        "Profile update failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  },

  /**
   * Upload avatar image
   * @param {FormData} formData - FormData containing avatar file
   */
  uploadAvatar: async (formData) => {
    try {
      const response = await apiClient.put("/users/me", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      logger.info("Avatar uploaded successfully", response);

      // Update user_data in localStorage with full avatar URL
      if (response.success && response.data) {
        const userData = JSON.parse(localStorage.getItem("user_data") || "{}");
        // Construct full avatar URL
        const avatarPath = response.data.avatar;
        const fullAvatarUrl = avatarPath.startsWith("http")
          ? avatarPath
          : `${
              process.env.REACT_APP_API_URL || "http://localhost:5002/api"
            }${avatarPath}`.replace("/api", "");

        userData.avatar = fullAvatarUrl;
        localStorage.setItem("user_data", JSON.stringify(userData));

        logger.info("Updated user avatar URL:", fullAvatarUrl);

        // Dispatch custom event to trigger UI updates
        window.dispatchEvent(
          new CustomEvent("user-updated", {
            detail: { avatar: fullAvatarUrl },
          })
        );
        logger.info("Dispatched user-updated event");
      }

      return response;
    } catch (error) {
      logger.error(
        "Avatar upload failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  },

  /**
   * Change password
   * @param {object} passwordData - { currentPassword, newPassword }
   */
  changePassword: async (passwordData) => {
    const response = await apiClient.put(
      "/users/change-password",
      passwordData
    );
    return response;
  },

  /**
   * Request password reset
   * @param {string} email - User's email address
   */
  forgotPassword: async (email) => {
    const response = await apiClient.post("/users/forgot-password", { email });
    return response;
  },
};

// =============================================================================
// CART API
// =============================================================================
export const cartApi = {
  /**
   * Get user's cart
   */
  getCart: async () => {
    const response = await apiClient.get("/cart");
    return response;
  },

  /**
   * Add item to cart
   */
  addToCart: async (productId, quantity = 1, options = {}) => {
    const response = await apiClient.post("/cart", {
      productId,
      quantity,
      ...options,
    });
    return response;
  },

  /**
   * Update cart item quantity
   */
  updateCartItem: async (itemId, quantity) => {
    try {
      const response = await apiClient.put(`/cart/update/${itemId}`, {
        quantity,
      });
      logger.info("Cart item updated:", { itemId, quantity });
      return response;
    } catch (error) {
      logger.error(
        "Cart update failed:",
        error.response?.data || error.message
      );
      throw error;
    }
  },

  /**
   * Remove item from cart
   */
  removeCartItem: async (itemId) => {
    const response = await apiClient.delete(`/cart/item/${itemId}`);
    return response;
  },

  /**
   * Clear entire cart
   */
  clearCart: async () => {
    const response = await apiClient.delete("/cart/clear");
    return response;
  },
};

// =============================================================================
// ORDERS API
// =============================================================================
export const orderApi = {
  /**
   * Create new order
   */
  createOrder: async (orderData) => {
    const response = await apiClient.post("/orders", orderData);
    return response;
  },

  /**
   * Get user order history
   */
  getUserOrders: async () => {
    const response = await apiClient.get("/orders");
    return response;
  },

  /**
   * Get user orders (alias for getUserOrders)
   */
  getOrders: async () => {
    const response = await apiClient.get("/orders");
    return response;
  },

  /**
   * Get dashboard statistics (admin/manager/staff)
   */
  getDashboardStats: async () => {
    const response = await apiClient.get("/admin/orders/stats");
    return response;
  },
  /**
   * Get single order by orderId
   * @param {string} orderId - Order ID
   */
  getOrderById: async (orderId) => {
    const response = await apiClient.get(`/orders/${orderId}`);
    return response;
  },

  /**
   * Confirm MOMO order (for development - creates order from frontend after payment)
   * @param {Object} data - Order confirmation data
   */
  confirmMomoOrder: async (data) => {
    const response = await apiClient.post("/orders/momo/confirm", data);
    return response;
  },

  /**
   * Cancel order
   * @param {string} orderId - Order ID
   */
  cancelOrder: async (orderId) => {
    const response = await apiClient.put(`/orders/${orderId}/cancel`, {});
    return response;
  },
};

// =============================================================================
// AI CHATBOT API
// =============================================================================
export const aiApi = {
  /**
   * Smart chat with automatic tool detection
   */
  chatSmart: async (message, conversationId, userId) => {
    const response = await apiClient.post("/ai/chat-smart", {
      message,
      conversationId,
      userId,
    });
    return response;
  },

  /**
   * Execute specific AI tool
   */
  executeTool: async (tool, arguments_) => {
    const response = await apiClient.post("/ai/tool-execute", {
      tool,
      arguments: arguments_,
    });
    return response;
  },

  /**
   * Get available AI providers
   */
  getProviders: async () => {
    const response = await apiClient.get("/ai/providers");
    return response;
  },
};

// =============================================================================
// CONTACT API
// =============================================================================
export const contactApi = {
  /**
   * Submit contact form
   */
  submit: async (contactData) => {
    const response = await apiClient.post("/contact", contactData);
    return response;
  },
};

// =============================================================================
// PAYMENT API
// =============================================================================
export const paymentApi = {
  /**
   * Create MoMo payment
   */
  createMomoPayment: async (orderData) => {
    const response = await apiClient.post("/payment/momo", orderData);
    return response;
  },

  /**
   * Check MoMo payment status
   */
  checkMomoStatus: async (orderId) => {
    const response = await apiClient.get(`/payment/momo/status/${orderId}`);
    return response;
  },
};

// =============================================================================
// PROMOTIONS API
// =============================================================================
export const promotionsApi = {
  /**
   * Get all active promotions
   */
  getPromotions: async () => {
    const response = await apiClient.get("/promotions");
    return response;
  },

  /**
   * Validate promotion code
   * @param {string} code - Promotion code to validate
   * @param {number} orderAmount - Order amount in VND
   */
  validatePromotion: async (code, orderAmount) => {
    const response = await apiClient.post("/promotions/validate", {
      code,
      orderAmount,
    });
    return response;
  },
};

// =============================================================================
// ADMIN API
// =============================================================================
export const adminApi = {
  /**
   * Get all users (admin/manager only)
   * @param {Object} params - Query parameters (role, page, limit, q)
   */
  getAllUsers: async (params = {}) => {
    const response = await apiClient.get("/users/admin/all", { params });
    return response;
  },

  /**
   * Get user by ID (admin/manager only)
   * @param {string} userId - User ID
   */
  getUserById: async (userId) => {
    const response = await apiClient.get(`/users/admin/${userId}`);
    return response;
  },

  /**
   * Update user role (admin only)
   * @param {string} userId - User ID
   * @param {string} role - New role (User, Staff, Manager, Admin)
   */
  updateUserRole: async (userId, role) => {
    const response = await apiClient.put(`/users/admin/${userId}/role`, {
      role,
    });
    return response;
  },

  /**
   * Update user status (admin only)
   * @param {string} userId - User ID
   * @param {string} status - New status (active, locked, inactive)
   */
  updateUserStatus: async (userId, status) => {
    const response = await apiClient.put(`/users/admin/${userId}/status`, {
      status,
    });
    return response;
  },

  /**
   * Update user information (admin only)
   * @param {string} userId - User ID
   * @param {Object} userData - Updated user data (name, email, phone)
   */
  updateUser: async (userId, userData) => {
    const response = await apiClient.put(`/users/admin/${userId}`, userData);
    return response;
  },

  /**
   * Delete user (admin only)
   * @param {string} userId - User ID
   */
  deleteUser: async (userId) => {
    const response = await apiClient.delete(`/users/admin/${userId}`);
    return response;
  },

  /**
   * Create admin account (admin only)
   * @param {Object} userData - User data (name, email, password, role, phone)
   */
  createAdminAccount: async (userData) => {
    const response = await apiClient.post("/users/admin/create", userData);
    return response;
  },

  /**
   * Create customer account (admin/manager only)
   * @param {Object} customerData - Customer data (name, email, phone, address fields, customerGroup, status, sendEmail)
   */
  createCustomerAccount: async (customerData) => {
    const response = await apiClient.post(
      "/users/admin/create-customer",
      customerData
    );
    return response;
  },

  /**
   * Update user by admin (admin only)
   * @param {string} userId - User ID
   * @param {Object} userData - Updated user data
   */
  updateUserByAdmin: async (userId, userData) => {
    const response = await apiClient.put(`/users/admin/${userId}`, userData);
    return response;
  },

  /**
   * Get all orders (admin/manager/staff only)
   * @param {Object} params - Query parameters (page, limit, status, q)
   */
  getAllOrders: async (params = {}) => {
    // Add forAdmin flag to ensure staff can see all orders
    const response = await apiClient.get("/admin/orders", {
      params: { ...params, forAdmin: true },
    });
    return response;
  },

  /**
   * Update order status (admin/manager/staff only)
   * @param {string} orderId - Order ID
   * @param {string} status - New status
   */
  updateOrderStatus: async (orderId, status) => {
    const response = await apiClient.put(`/orders/${orderId}/status`, {
      status,
    });
    return response;
  },

  /**
   * Create new product (admin/manager only)
   * @param {FormData} formData - Product data with image
   */
  createProduct: async (formData) => {
    const response = await apiClient.post("/products", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response;
  },

  /**
   * Update product (admin/manager only)
   * @param {string} productId - Product ID
   * @param {FormData} formData - Updated product data with optional image
   */
  updateProduct: async (productId, formData) => {
    const response = await apiClient.put(`/products/${productId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response;
  },

  deleteProduct: async (productId) => {
    const response = await apiClient.delete(`/products/${productId}`);
    return response;
  },

  /**
   * Get all promotions/discounts (admin only)
   * @param {Object} params - Query parameters
   */
  getPromotions: async (params = {}) => {
    const response = await apiClient.get("/promotions", { params });
    return response;
  },

  /**
   * Create new promotion/discount (admin only)
   * @param {Object} data - Promotion data
   */
  createPromotion: async (data) => {
    const response = await apiClient.post("/promotions", data);
    return response;
  },

  /**
   * Update promotion/discount (admin only)
   * @param {string} id - Promotion ID
   * @param {Object} data - Updated promotion data
   */
  updatePromotion: async (id, data) => {
    const response = await apiClient.put(`/promotions/${id}`, data);
    return response;
  },

  /**
   * Delete promotion/discount (admin only)
   * @param {string} id - Promotion ID
   */
  deletePromotion: async (id) => {
    const response = await apiClient.delete(`/promotions/${id}`);
    return response;
  },
};

// Address API functions
export const addressApi = {
  /**
   * Get all user addresses
   */
  getAddresses: async () => {
    const response = await apiClient.get("/addresses");
    return response;
  },

  /**
   * Create new address
   * @param {Object} addressData - Address data
   */
  createAddress: async (addressData) => {
    const response = await apiClient.post("/addresses", addressData);
    return response;
  },

  /**
   * Update address
   * @param {string} id - Address ID
   * @param {Object} addressData - Updated address data
   */
  updateAddress: async (id, addressData) => {
    const response = await apiClient.put(`/addresses/${id}`, addressData);
    return response;
  },

  /**
   * Delete address
   * @param {string} id - Address ID
   */
  deleteAddress: async (id) => {
    const response = await apiClient.delete(`/addresses/${id}`);
    return response;
  },

  /**
   * Set address as default
   * @param {string} id - Address ID
   */
  setDefaultAddress: async (id) => {
    const response = await apiClient.patch(`/addresses/${id}/default`);
    return response;
  },
};

export default apiClient;
