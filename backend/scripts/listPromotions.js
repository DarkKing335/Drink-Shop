const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const Promotion = require("../models/Promotion");

async function listPromotions() {
  try {
    // Connect to MongoDB
    const mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/drink-shop";
    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB\n");

    // Get all promotions
    const promotions = await Promotion.find({}).sort({ createdAt: -1 });
    
    console.log(`Found ${promotions.length} promotions:\n`);
    console.log("=".repeat(80));
    
    promotions.forEach((promo, index) => {
      console.log(`\n${index + 1}. ${promo.title}`);
      console.log(`   Code: ${promo.code}`);
      console.log(`   Description: ${promo.description}`);
      console.log(`   Discount: ${promo.discount}${promo.discountType === 'percentage' ? '%' : 'đ'}`);
      console.log(`   Min Order: ${promo.minOrderAmount.toLocaleString()}đ`);
      if (promo.maxDiscount) {
        console.log(`   Max Discount: ${promo.maxDiscount.toLocaleString()}đ`);
      }
      console.log(`   Active: ${promo.active ? 'Yes' : 'No'}`);
      console.log(`   Valid: ${promo.startDate.toLocaleDateString()} - ${promo.endDate.toLocaleDateString()}`);
    });
    
    console.log("\n" + "=".repeat(80));
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

listPromotions();
