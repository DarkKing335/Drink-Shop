const User = require("../models/User");
const createLogger = require("./logger");
const logger = createLogger("SeedHelper");

/**
 * Default users to seed in empty database
 */
const DEFAULT_USERS = [
  {
    name: "Admin User",
    email: "admin@ued.com",
    password: "Admin123!",
    role: "Admin",
    status: "active",
    phone: "0901234567",
  },
  {
    name: "Manager User",
    email: "manager@ued.com",
    password: "Manager123!",
    role: "Manager",
    status: "active",
    phone: "0901234568",
  },
  {
    name: "Staff User",
    email: "staff@ued.com",
    password: "Staff123!",
    role: "Staff",
    status: "active",
    phone: "0901234569",
  },
  {
    name: "Customer User",
    email: "user@ued.com",
    password: "User123!",
    role: "User",
    status: "active",
    phone: "0901234570",
  },
];

/**
 * Seeds default users into the database
 * @returns {Promise<Array>} Array of created users
 */
const seedDefaultUsers = async () => {
  try {
    // Check if any users already exist
    const existingUserCount = await User.countDocuments();

    if (existingUserCount > 0) {
      logger.info(
        `Users already exist (${existingUserCount}), skipping auto-seed`
      );
      return [];
    }

    logger.info("🌱 Database is empty, seeding default users...");

    const createdUsers = [];

    for (const userData of DEFAULT_USERS) {
      try {
        // Check if user already exists (extra safety)
        const exists = await User.findOne({ email: userData.email });
        if (exists) {
          logger.info(`  ⏭️  Skipped: ${userData.email} (already exists)`);
          continue;
        }

        // Create user (password will be hashed by pre-save hook)
        const user = await User.create(userData);
        createdUsers.push({
          name: user.name,
          email: user.email,
          role: user.role,
          password: userData.password, // For logging only
        });

        logger.info(`  ✅ Created: ${user.email} (${user.role})`);
      } catch (error) {
        logger.error(`  ❌ Failed to create ${userData.email}:`, error.message);
      }
    }

    if (createdUsers.length > 0) {
      logger.info(`\n${"=".repeat(60)}`);
      logger.info("🎉 Auto-seed completed successfully!");
      logger.info("=".repeat(60));
      logger.info("\nTest Account Credentials:");
      logger.info("─".repeat(60));

      createdUsers.forEach((user) => {
        logger.info(`\n📧 ${user.email}`);
        logger.info(`   Password: ${user.password}`);
        logger.info(`   Role: ${user.role.toUpperCase()}`);
      });

      logger.info("\n" + "─".repeat(60));
      logger.info("You can now login with these accounts!");
      logger.info("=".repeat(60) + "\n");
    }

    return createdUsers;
  } catch (error) {
    logger.error("❌ Auto-seed failed:", error.message);
    throw error;
  }
};

module.exports = {
  seedDefaultUsers,
  DEFAULT_USERS,
};
