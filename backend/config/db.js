const mongoose = require("mongoose");
const createLogger = require("../utils/logger");
const logger = createLogger("MongoDB");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 2,
      heartbeatFrequencyMS: 10000, // Check connection health every 10 seconds
      retryWrites: true,
      retryReads: true,
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);

    // Handle connection events
    mongoose.connection.on("disconnected", () => {
      logger.warn("⚠️  MongoDB disconnected. Will attempt to reconnect...");
    });

    mongoose.connection.on("reconnected", () => {
      logger.info("✅ MongoDB reconnected successfully");
    });

    mongoose.connection.on("error", (err) => {
      logger.error(`❌ MongoDB connection error: ${err}`);
    });

    mongoose.connection.on("connected", () => {
      logger.info("✅ MongoDB connection established");
    });
  } catch (error) {
    logger.error(`❌ MongoDB Connection Failed: ${error.message}`);
    logger.error("Retrying in 5 seconds...");

    // Retry connection after 5 seconds instead of crashing
    setTimeout(() => {
      connectDB();
    }, 5000);
  }
};

module.exports = connectDB;
