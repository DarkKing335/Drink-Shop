const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const Promotion = require("../models/Promotion");

const newPromotions = [
  {
    title: "Giảm 10% cho đơn từ 100.000đ",
    description: "Áp dụng cho tất cả đồ uống khi đơn hàng từ 100.000đ",
    code: "DRINK10",
    discount: 10,
    discountType: "percentage",
    image: null,
    startDate: new Date("2025-12-28"),
    endDate: new Date("2026-03-28"),
    active: true,
    minOrderAmount: 100000,
    maxDiscount: 20000,
    usageLimit: null,
    usageCount: 0,
  },
  {
    title: "Miễn phí Ship cho đơn từ 150.000đ",
    description: "Free ship toàn quốc khi mua từ 150.000đ",
    code: "FREESHIP",
    discount: 25000,
    discountType: "fixed",
    image: null,
    startDate: new Date("2025-12-28"),
    endDate: new Date("2026-06-28"),
    active: true,
    minOrderAmount: 150000,
    maxDiscount: null,
    usageLimit: null,
    usageCount: 0,
  },
  {
    title: "Cuối tuần - Giảm 25%",
    description: "Giảm 25% vào thứ 7 và Chủ nhật hàng tuần",
    code: "WEEKEND25",
    discount: 25,
    discountType: "percentage",
    image: null,
    startDate: new Date("2025-12-28"),
    endDate: new Date("2026-12-28"),
    active: true,
    minOrderAmount: 80000,
    maxDiscount: 60000,
    usageLimit: null,
    usageCount: 0,
  },
];

async function addPromotions() {
  try {
    // Connect to MongoDB
    const mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/drink-shop";
    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    // Add each promotion
    for (const promoData of newPromotions) {
      try {
        // Check if promotion code already exists
        const existing = await Promotion.findOne({ code: promoData.code });
        if (existing) {
          console.log(`⏭️  Skipped: ${promoData.code} (already exists)`);
          continue;
        }

        // Create promotion
        const promotion = await Promotion.create(promoData);
        console.log(`✅ Created: ${promotion.code} - ${promotion.title}`);
      } catch (error) {
        console.error(`❌ Failed to create ${promoData.code}:`, error.message);
      }
    }

    console.log("\n🎉 Promotion seeding completed successfully!");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("Database connection closed");
  }
}

addPromotions();
