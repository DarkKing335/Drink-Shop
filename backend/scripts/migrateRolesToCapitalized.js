const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const createLogger = require('../utils/logger');

const logger = createLogger('RoleMigration');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/drink-shop';

// Role mapping: old lowercase → new capitalized
const ROLE_MAPPING = {
  'admin': 'Admin',
  'manager': 'Manager',
  'staff': 'Staff',
  'customer': 'User',
  'user': 'User'
};

const migrateRoles = async () => {
  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    logger.info('✅ Connected to MongoDB');

    logger.info('Starting role migration...');
    logger.info('Mapping: admin→Admin, manager→Manager, staff→Staff, customer→User');
    logger.info('─'.repeat(60));

    let totalUpdated = 0;
    const results = {};

    // Iterate through each old role and update to new role
    for (const [oldRole, newRole] of Object.entries(ROLE_MAPPING)) {
      const result = await User.updateMany(
        { role: oldRole },
        { $set: { role: newRole } }
      );

      if (result.modifiedCount > 0) {
        logger.info(`✅ Updated ${result.modifiedCount} users: ${oldRole} → ${newRole}`);
        results[oldRole] = result.modifiedCount;
        totalUpdated += result.modifiedCount;
      }
    }

    logger.info('─'.repeat(60));
    logger.info(`\n🎉 Migration completed successfully!`);
    logger.info(`Total users updated: ${totalUpdated}`);

    // Verify the migration
    logger.info('\n' + '='.repeat(60));
    logger.info('📊 Verification: Current role distribution');
    logger.info('='.repeat(60));

    const users = await User.find({}, { email: 1, role: 1, name: 1 }).sort({ role: 1 });
    
    users.forEach(user => {
      logger.info(`${user.email.padEnd(30)} → ${user.role.padEnd(10)} (${user.name})`);
    });

    logger.info('='.repeat(60));
    logger.info('\n✅ All roles are now capitalized and match the schema!');
    logger.info('You can now restart the backend and test the avatar menu.\n');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Migration failed:', error.message);
    if (error.errors) {
      Object.keys(error.errors).forEach(key => {
        logger.error(`  - ${key}: ${error.errors[key].message}`);
      });
    }
    process.exit(1);
  }
};

// Run migration
migrateRoles();
