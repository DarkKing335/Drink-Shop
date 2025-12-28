const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");
const Promotion = require("../models/Promotion");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const createLogger = require("./logger");
const logger = createLogger("SeedData");

/**
 * Sample products data
 */
const SAMPLE_PRODUCTS = [
  {
    name: "Cà Phê Đen Đá",
    description: "Cà phê đen đá pha phin truyền thống Việt Nam",
    price: 25000,
    category: "coffee",
    image: "/uploads/products/cafe-den-da.jpg",
    sizes: [
      { name: "Nhỏ", price: 25000 },
      { name: "Vừa", price: 30000 },
      { name: "Lớn", price: 35000 },
    ],
    toppings: ["Trân châu", "Thạch dừa", "Kem cheese"],
    inStock: true,
    isActive: true,
  },
  {
    name: "Trà Sữa Trân Châu",
    description: "Trà sữa trân châu đường đen thơm ngon",
    price: 35000,
    category: "milk-tea",
    image: "/uploads/products/tra-sua-tran-chau.jpg",
    sizes: [
      { name: "Nhỏ", price: 35000 },
      { name: "Vừa", price: 40000 },
      { name: "Lớn", price: 45000 },
    ],
    toppings: ["Trân châu đen", "Thạch dừa", "Pudding"],
    inStock: true,
    isActive: true,
  },
  {
    name: "Sinh Tố Bơ",
    description: "Sinh tố bơ tươi ngon bổ dưỡng",
    price: 40000,
    category: "smoothie",
    image: "/uploads/products/sinh-to-bo.jpg",
    sizes: [
      { name: "Nhỏ", price: 40000 },
      { name: "Vừa", price: 45000 },
      { name: "Lớn", price: 50000 },
    ],
    toppings: ["Hạt é", "Thạch dừa", "Mít"],
    inStock: true,
    isActive: true,
  },
  {
    name: "Nước Ép Cam",
    description: "Nước ép cam tươi 100%",
    price: 30000,
    category: "juice",
    image: "/uploads/products/nuoc-ep-cam.jpg",
    sizes: [
      { name: "Nhỏ", price: 30000 },
      { name: "Vừa", price: 35000 },
      { name: "Lớn", price: 40000 },
    ],
    toppings: [],
    inStock: true,
    isActive: true,
  },
  {
    name: "Trà Ô Long",
    description: "Trà ô long tươi mát",
    price: 28000,
    category: "tea",
    image: "/uploads/products/tra-olong.jpg",
    sizes: [
      { name: "Nhỏ", price: 28000 },
      { name: "Vừa", price: 33000 },
      { name: "Lớn", price: 38000 },
    ],
    toppings: ["Trân châu", "Thạch trái cây"],
    inStock: true,
    isActive: true,
  },
];

/**
 * Sample promotions data
 */
const SAMPLE_PROMOTIONS = [
  {
    title: "Giảm 20% cho đơn hàng đầu tiên",
    description: "Giảm 20% cho khách hàng mới với đơn hàng từ 100k",
    code: "WELCOME20",
    discount: 20,
    discountType: "percentage",
    startDate: new Date(),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    active: true,
    minOrderAmount: 100000,
    maxDiscount: 50000,
    usageLimit: 100,
    usedCount: 0,
  },
  {
    title: "Miễn phí ship cho đơn từ 200k",
    description: "Freeship cho đơn hàng từ 200.000đ",
    code: "FREESHIP",
    discount: 15000,
    discountType: "fixed",
    startDate: new Date(),
    endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days
    active: true,
    minOrderAmount: 200000,
    maxDiscount: 15000,
    usageLimit: 200,
    usedCount: 0,
  },
  {
    title: "Giảm 15% cho sinh viên",
    description: "Giảm 15% với thẻ sinh viên",
    code: "STUDENT15",
    discount: 15,
    discountType: "percentage",
    startDate: new Date(),
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
    active: true,
    minOrderAmount: 50000,
    maxDiscount: 30000,
    usageLimit: 500,
    usedCount: 0,
  },
];

/**
 * Seeds sample products
 */
const seedProducts = async () => {
  try {
    const existingCount = await Product.countDocuments();
    if (existingCount > 0) {
      logger.info(`Products already exist (${existingCount}), skipping seed`);
      return;
    }

    const products = await Product.insertMany(SAMPLE_PRODUCTS);
    logger.info(`Seeded ${products.length} products`);
    return products;
  } catch (error) {
    logger.error("Error seeding products:", error);
    throw error;
  }
};

/**
 * Seeds sample promotions
 */
const seedPromotions = async () => {
  try {
    const existingCount = await Promotion.countDocuments();
    if (existingCount > 0) {
      logger.info(`Promotions already exist (${existingCount}), skipping seed`);
      return;
    }

    const promotions = await Promotion.insertMany(SAMPLE_PROMOTIONS);
    logger.info(`Seeded ${promotions.length} promotions`);
    return promotions;
  } catch (error) {
    logger.error("Error seeding promotions:", error);
    throw error;
  }
};

/**
 * Seeds sample carts for users
 */
const seedCarts = async (users, products) => {
  try {
    const existingCount = await Cart.countDocuments();
    if (existingCount > 0) {
      logger.info(`Carts already exist (${existingCount}), skipping seed`);
      return;
    }

    const carts = [];
    for (const user of users) {
      if (user.role === "User") {
        // Create carts for regular users
        const cartItems = products.slice(0, 3).map((product) => ({
          productId: product._id,
          quantity: Math.floor(Math.random() * 3) + 1,
          size: product.sizes[0].name,
          toppings: product.toppings.slice(0, 1),
          sugar: 100,
          ice: 100,
        }));

        carts.push({
          userId: user._id,
          items: cartItems,
        });
      }
    }

    if (carts.length > 0) {
      await Cart.insertMany(carts);
      logger.info(`Seeded ${carts.length} carts`);
    }
    return carts;
  } catch (error) {
    logger.error("Error seeding carts:", error);
    throw error;
  }
};

/**
 * Seeds sample orders
 */
const seedOrders = async (users, products) => {
  try {
    const existingCount = await Order.countDocuments();
    if (existingCount > 0) {
      logger.info(`Orders already exist (${existingCount}), skipping seed`);
      return;
    }

    const orders = [];
    const customerUsers = users.filter((user) => user.role === "User");

    for (let i = 0; i < 5; i++) {
      const user = customerUsers[i % customerUsers.length];
      const orderItems = products.slice(0, 2).map((product) => ({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: Math.floor(Math.random() * 2) + 1,
        size: product.sizes[0].name,
        toppings: product.toppings.slice(0, 1),
        sugar: 100,
        ice: 100,
      }));

      const subtotal = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      orders.push({
        orderId: `ORD${Date.now()}${i}`,
        userId: user._id,
        email: user.email,
        phone: user.phone,
        items: orderItems,
        subtotal: subtotal,
        discount: 0,
        shippingFee: 15000,
        total: subtotal + 15000,
        status: [
          "pending",
          "confirmed",
          "processing",
          "shipping",
          "completed",
          "cancelled",
        ][Math.floor(Math.random() * 6)],
        paymentMethod: "cash",
        paymentStatus: "paid",
        shippingAddress: {
          street: `${Math.floor(Math.random() * 100) + 1} Đường ABC`,
          ward: "Phường Bến Nghé",
          district: "Quận 1",
          city: "TP. Hồ Chí Minh",
        },
        notes: "Giao hàng cẩn thận",
      });
    }

    if (orders.length > 0) {
      await Order.insertMany(orders);
      logger.info(`Seeded ${orders.length} orders`);
    }
    return orders;
  } catch (error) {
    logger.error("Error seeding orders:", error);
    throw error;
  }
};

/**
 * Main seed function
 */
const seedAllData = async () => {
  try {
    logger.info("Starting data seeding...");

    // Get existing users
    const users = await User.find({});
    if (users.length === 0) {
      logger.warn("No users found. Please seed users first.");
      return;
    }

    // Seed products
    const products = await seedProducts();

    // Seed promotions
    const promotions = await seedPromotions();

    // Seed carts
    if (products && products.length > 0) {
      await seedCarts(users, products);
    }

    // Seed orders (always try to seed if no orders exist)
    const existingProducts = await Product.find({});
    if (existingProducts.length > 0) {
      await seedOrders(users, existingProducts);
    }

    logger.info("Data seeding completed successfully!");
  } catch (error) {
    logger.error("Error during data seeding:", error);
    throw error;
  }
};

module.exports = {
  seedAllData,
  seedProducts,
  seedPromotions,
  seedCarts,
  seedOrders,
};

// Run if called directly
if (require.main === module) {
  const mongoose = require("mongoose");
  const path = require("path");
  const dotenv = require("dotenv");

  // Load environment variables
  dotenv.config({ path: path.join(__dirname, "..", ".env") });

  async function main() {
    try {
      console.log("Starting seed script...");
      // Connect to MongoDB
      const mongoUri =
        process.env.MONGODB_URI || "mongodb://mongodb:27017/drink-shop";
      console.log("Connecting to:", mongoUri);
      await mongoose.connect(mongoUri);
      console.log("Connected to MongoDB");

      // Run seeding
      await seedAllData();

      console.log("Seeding completed successfully!");
    } catch (error) {
      console.error("Seeding failed:", error);
      process.exit(1);
    } finally {
      await mongoose.connection.close();
      console.log("Database connection closed");
    }
  }

  main();
}
