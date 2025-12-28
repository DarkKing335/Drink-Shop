const path = require("path");
const fs = require("fs");
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const helmet = require("helmet");
const createLogger = require("./utils/logger");
const logger = createLogger("Server");

dotenv.config({ path: path.join(__dirname, ".env") });

const PORT = process.env.PORT || 5002;
const app = express();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());
// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(morgan("dev"));
app.use(helmet());

// Security helpers
const security = require("./middleware/security");
// Sanitize query params and validate content-type for API routes
app.use("/api", security.sanitizeQuery);
app.use("/api", security.validateContentType());

const uploadsPath = path.join(__dirname, "uploads");
if (fs.existsSync(uploadsPath)) {
  app.use("/uploads", express.static(uploadsPath));
}

let dbConnected = false;
const connectDBPath = path.join(__dirname, "config", "db.js");

// Auto-seed helper
const autoSeedUsers = async () => {
  try {
    const seedHelper = require("./utils/seedHelper");
    await seedHelper.seedDefaultUsers();
  } catch (error) {
    logger.error("Auto-seed error:", error.message);
  }
};

// Skip DB connection entirely in test mode to enable fast mock testing
if (process.env.NODE_ENV !== "test") {
  if (fs.existsSync(connectDBPath)) {
    try {
      const connectDB = require(connectDBPath);
      connectDB();
      const mongoose = require("mongoose");
      mongoose.connection.on("connected", async () => {
        dbConnected = true;
        logger.info("✅ MongoDB connected (backend/server.js)");

        // Auto-seed users if database is empty
        if (process.env.NODE_ENV !== "test") {
          await autoSeedUsers();
        }
      });
      mongoose.connection.on("disconnected", () => {
        dbConnected = false;
        logger.warn("⚠️ MongoDB disconnected (backend/server.js)");
      });
    } catch (err) {
      logger.warn("Could not require connectDB:", err.message);
    }
  } else {
    logger.warn(
      "No DB config found in backend; continuing without DB connection"
    );
  }
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbConnected });
});

let controllersMounted = false;

const tryMountControllers = () => {
// Skip DB connection entirely in test mode to enable fast mock testing
if (process.env.NODE_ENV !== "test") {
  try {
    logger.info("Starting to mount controllers...");

    // Load essential controllers
    const productController = require("./controllers/productController");
    const userController = require("./controllers/userController");
    const promotionController = require("./controllers/promotionController");
    const orderController = require("./controllers/orderController");

    logger.info("Core controllers loaded");

    // Import middleware
    const {
      protect,
      authorize,
      optionalProtect,
    } = require("./middleware/auth");

    // Products (public)
    app.get("/api/products", productController.getProducts);
    app.get("/api/products/:id", productController.getProductById);
    app.get("/api/search", productController.searchProducts);

    // Load upload middleware early
    const upload = require("./middleware/upload");

    // Admin Product CRUD routes (protected)
    app.post(
      "/api/products",
      protect,
      authorize("admin", "manager"),
      upload.single("image"),
      productController.createProduct
    );
    app.put(
      "/api/products/:id",
      protect,
      authorize("admin", "manager"),
      upload.single("image"),
      productController.updateProduct
    );
    app.delete(
      "/api/products/:id",
      protect,
      authorize("admin", "manager"),
      productController.deleteProduct
    );

    // Auth routes
    app.post("/api/users/register", userController.register);
    app.post("/api/users/login", userController.login);

    // Protected user routes
    app.get("/api/users/me", protect, userController.getMe);
    app.put(
      "/api/users/me",
      protect,
      upload.single("avatar"),
      userController.updateProfile
    );
    app.get("/api/users/orders", protect, userController.getUserOrders);

    // Address routes
    const addressRoutes = require("./routes/addressRoutes");
    app.use("/api/addresses", addressRoutes);

    // Password management routes
    app.put(
      "/api/users/change-password",
      protect,
      userController.changePassword
    );
    app.post("/api/users/forgot-password", userController.forgotPassword);
    app.post("/api/users/reset-password/:token", userController.resetPassword);

    // Admin user management
    app.get(
      "/api/users/admin/all",
      protect,
      authorize("admin", "manager"),
      userController.getAllUsers
    );
    app.get(
      "/api/users/admin/:id",
      protect,
      authorize("admin", "manager"),
      userController.getUserById
    );
    app.put(
      "/api/users/admin/:id/role",
      protect,
      authorize("admin"),
      userController.updateUserRole
    );
    app.delete(
      "/api/users/admin/:id",
      protect,
      authorize("admin"),
      userController.deleteUser
    );
    app.put(
      "/api/users/admin/:id/status",
      protect,
      authorize("admin"),
      userController.updateUserStatus
    );
    app.post(
      "/api/users/admin/create",
      protect,
      authorize("admin"),
      userController.createAdminAccount
    );
    app.post(
      "/api/users/admin/create-customer",
      protect,
      authorize("admin", "manager"),
      userController.createCustomerAccount
    );
    app.put(
      "/api/users/admin/:id",
      protect,
      authorize("admin"),
      userController.updateUserByAdmin
    );

    // Contact routes
    const contactController = require("./controllers/contactController");
    app.post(
      "/api/contact",
      security.contactLimiter,
      contactController.submitContact
    );
    app.get(
      "/api/contact/admin",
      protect,
      authorize("admin", "manager"),
      contactController.listContacts
    );
    app.put(
      "/api/contact/:id/status",
      protect,
      authorize("admin", "manager"),
      contactController.updateContactStatus
    );

    // Payment routes
    const paymentController = require("./controllers/paymentController");
    app.post(
      "/api/payment/momo",
      security.paymentLimiter,
      paymentController.createMomoPayment
    );
    app.post("/api/payment/momo/callback", paymentController.momoCallback);
    app.get(
      "/api/payment/momo/status/:orderId",
      security.paymentLimiter,
      paymentController.checkMomoPaymentStatus
    );

    // AI routes
    const aiRoutes = require("./routes/ai");
    app.use("/api/ai", aiRoutes);
    logger.info("AI routes mounted");

    // Cart routes
    const cartController = require("./controllers/cartController");
    app.get("/api/cart", protect, cartController.getCart);
    app.post("/api/cart", protect, cartController.addToCart);
    app.put("/api/cart/update/:itemId", protect, cartController.updateCartItem);
    app.delete(
      "/api/cart/item/:itemId",
      protect,
      cartController.removeCartItem
    );
    app.delete("/api/cart/clear", protect, cartController.clearCart);

    // Order routes
    app.post("/api/orders", protect, orderController.createOrder);
    app.post(
      "/api/orders/momo/confirm",
      optionalProtect,
      orderController.confirmMomoOrder
    );
    app.get("/api/orders", protect, orderController.getOrders);
    app.get("/api/orders/:id", protect, orderController.getOrderById);
    app.put("/api/orders/:orderId/cancel", protect, orderController.cancelOrder);
    app.put(
      "/api/orders/:orderId/status",
      protect,
      authorize("admin", "manager", "staff"),
      orderController.updateOrderStatus
    );

    // Promotion/Discount routes
    // promotionController already imported at line 105

    // Public - get all active promotions
    app.get("/api/promotions", promotionController.getPromotions);

    // Public - validate promo code (requires auth)
    app.post(
      "/api/promotions/validate",
      protect,
      promotionController.validatePromotionCode
    );

    // Admin only - CRUD operations
    app.post(
      "/api/promotions",
      protect,
      authorize("admin"),
      upload.single("image"),
      promotionController.createPromotion
    );
    app.put(
      "/api/promotions/:id",
      protect,
      authorize("admin"),
      upload.single("image"),
      promotionController.updatePromotion
    );
    app.delete(
      "/api/promotions/:id",
      protect,
      authorize("admin"),
      promotionController.deletePromotion
    );

    // Admin order routes
    app.get(
      "/api/admin/orders",
      protect,
      authorize("admin", "manager", "staff"),
      orderController.getOrders
    );
    app.get(
      "/api/admin/orders/stats",
      protect,
      authorize("admin", "manager", "staff"),
      orderController.getDashboardStats
    );
    app.get(
      "/api/admin/orders/revenue",
      protect,
      authorize("admin", "manager", "staff"),
      orderController.getRevenueSeries
    );

    // Promotions routes
    // promotionController already imported at top

    // Admin product routes
    app.post(
      "/api/admin/products",
      protect,
      authorize("admin", "manager"),
      upload.single("image"),
      productController.createProduct
    );
    app.put(
      "/api/admin/products/:id",
      protect,
      authorize("admin", "manager"),
      upload.single("image"),
      productController.updateProduct
    );
    app.delete(
      "/api/admin/products/:id",
      protect,
      authorize("admin", "manager"),
      productController.deleteProduct
    );

    controllersMounted = true;
    logger.info(
      "Mounted controllers: products, users, cart, contact, payment, orders, promotions, admin-products"
    );
  } catch (err) {
    logger.warn("Failed to mount controllers:", err.message);
    logger.error(err.stack);
  }
} // Close the if (process.env.NODE_ENV !== "test") statement
}; // Close the tryMountControllers function

// Mount controllers when DB connects
try {
  const mongoose = require("mongoose");
  mongoose.connection.on("connected", () => {
    dbConnected = true;
    logger.info("✅ MongoDB connected (backend/server.js)");
    tryMountControllers();
  });
} catch (err) {
  // Already handled earlier if mongoose not available
}

// If DB is not configured/connected, provide mock endpoints so frontend can be tested
const mountMockControllers = () => {
  logger.info("Mounting mock API endpoints (no DB)");

  const mockProducts = [
    {
      _id: "1",
      name: "Mock Coffee",
      price: 39.0,
      category: "coffee",
      image: "/uploads/mock-coffee.jpg",
    },
    {
      _id: "2",
      name: "Mock Milk Tea",
      price: 29.0,
      category: "tea",
      image: "/uploads/mock-milktea.jpg",
    },
  ];

  const mockUsers = [];

  app.get("/api/products", (req, res) => {
    const q = (req.query.q || "").toLowerCase();
    const data = q
      ? mockProducts.filter(
          (p) => p.name.toLowerCase().includes(q) || p.category === q
        )
      : mockProducts;
    res.json({ success: true, count: data.length, data });
  });

  app.get("/api/products/:id", (req, res) => {
    const p = mockProducts.find((x) => x._id === req.params.id);
    if (!p)
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    res.json({ success: true, data: p });
  });

  app.get("/api/search", (req, res) => {
    const q = (req.query.q || "").toLowerCase();
    const data = mockProducts.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category === q
    );
    res.json({ success: true, count: data.length, data });
  });

  app.post("/api/users/register", (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, message: "email and password required" });
    const exists = mockUsers.find((u) => u.email === email);
    if (exists)
      return res.status(400).json({ success: false, message: "User exists" });
    const user = {
      id: String(mockUsers.length + 1),
      email,
      name: name || "Demo User",
    };
    mockUsers.push({ ...user, password });
    res.json({ success: true, data: user, token: "mock-token" });
  });

  app.post("/api/users/login", (req, res) => {
    const { email, password } = req.body;
    const user = mockUsers.find(
      (u) => u.email === email && u.password === password
    );
    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    const { password: pw, ...u } = user;
    res.json({ success: true, data: u, token: "mock-token" });
  });

  // Mock current user (no auth token handling in mock mode)
  app.get("/api/users/me", (req, res) => {
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized - mock mode" });
  });

  app.post("/api/contact", (req, res) => {
    res.json({ success: true, message: "Contact received (mock)" });
  });
};

// Mount mock controllers immediately so frontend can call API without DB
// COMMENTED OUT: This was causing mock endpoints to override real ones
// mountMockControllers();

// COMMENTED OUT: This catch-all was registered at startup and blocks
// the controllers that are mounted dynamically after DB connection
/*
app.use("/api", (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      message:
        "Backend running but not connected to DB. Set MONGODB_URI in .env to enable full API.",
    });
  }
  res
    .status(501)
    .json({ success: false, message: "API route not implemented" });
});
*/
// Centralized error handler (should be last middleware)
const errorHandler = require("./middleware/error");
app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    logger.info(
      `Backend listening on port ${PORT} — dbConnected=${dbConnected}`
    );
  });
}

module.exports = app;
