const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/drink-shop";

const fixRoles = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected!\n");

    const User = mongoose.model(
      "User",
      new mongoose.Schema(
        {
          role: String,
        },
        { strict: false }
      )
    );

    // Find users with lowercase roles or "customer"
    const users = await User.find({
      role: { $in: ["admin", "manager", "staff", "user", "customer"] },
    });

    console.log(`Found ${users.length} users with incorrect roles:\n`);

    for (const user of users) {
      let newRole = capitalize(user.role);
      if (user.role === "customer") newRole = "User";
      console.log(`  - ${user.email}: "${user.role}" → "${newRole}"`);
    }

    if (users.length > 0) {
      console.log("\n🔧 Fixing roles...");

      // Update all roles to capitalized format
      await User.updateMany({ role: "admin" }, { $set: { role: "Admin" } });

      await User.updateMany({ role: "manager" }, { $set: { role: "Manager" } });

      await User.updateMany({ role: "staff" }, { $set: { role: "Staff" } });

      await User.updateMany({ role: "user" }, { $set: { role: "User" } });

      await User.updateMany({ role: "customer" }, { $set: { role: "User" } });

      console.log("✅ All roles updated!\n");

      // Verify
      const admin = await User.findOne({ email: "admin@ued.com" });
      console.log("✅ Verification:");
      console.log("  Admin role is now:", admin.role);
    } else {
      console.log("\n✅ All roles are already correct!");
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
};

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

fixRoles();
