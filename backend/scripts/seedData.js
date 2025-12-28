const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const { seedAllData } = require("./seedData");
const createLogger = require("./logger");
const logger = createLogger("SeedScript");

async function main() {
  try {
    // Connect to MongoDB
    const mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/drink-shop";
    await mongoose.connect(mongoUri);
    logger.info("Connected to MongoDB");

    // Run seeding
    await seedAllData();

    logger.info("Seeding completed successfully!");
  } catch (error) {
    logger.error("Seeding failed:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    logger.info("Database connection closed");
  }
}

main();
