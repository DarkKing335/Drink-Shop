const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const createLogger = require('../utils/logger');

const logger = createLogger('Seeder');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/drink-shop';

// Seed users with @ued.com email format
const seedUsers = [
  {
    name: 'Admin User',
    email: 'admin@ued.com',
    password: 'Admin123!',
    role: 'Admin',
    status: 'active',
    phone: '0901234567',
  },
  {
    name: 'Manager User',
    email: 'manager@ued.com',
    password: 'Manager123!',
    role: 'Manager',
    status: 'active',
    phone: '0901234568',
  },
  {
    name: 'Staff User',
    email: 'staff@ued.com',
    password: 'Staff123!',
    role: 'Staff',
    status: 'active',
    phone: '0901234569',
  },
  {
    name: 'Customer User',
    email: 'user@ued.com',
    password: 'User123!',
    role: 'User',
    status: 'active',
    phone: '0901234570',
  },
];

const seedDatabase = async () => {
  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    logger.info('✅ Connected to MongoDB');

    logger.info('Clearing existing users...');
    await User.deleteMany({ email: { $regex: '@ued\\.com$' } });
    logger.info('✅ Cleared @ued.com users');

    logger.info('Creating seed users...');
    const createdUsers = [];

    for (const userData of seedUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push({
        name: user.name,
        email: user.email,
        role: user.role,
      });
      logger.info(`✅ Created: ${user.email} (${user.role})`);
    }

    logger.info('\n' + '='.repeat(60));
    logger.info('🎉 Seed completed successfully!');
    logger.info('='.repeat(60));
    logger.info('\nCreated Accounts:');
    logger.info('─'.repeat(60));
    
    createdUsers.forEach(user => {
      const password = seedUsers.find(u => u.email === user.email).password;
      logger.info(`
📧 Email:    ${user.email}
👤 Name:     ${user.name}
🔑 Password: ${password}
🎭 Role:     ${user.role.toUpperCase()}
      `);
    });

    logger.info('─'.repeat(60));
    logger.info('\nYou can now login with these credentials!');
    logger.info('Example: POST /api/users/login');
    logger.info('Body: { "email": "admin@ued", "password": "Admin123!" }');
    logger.info('='.repeat(60) + '\n');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Seed failed:', error.message);
    if (error.errors) {
      Object.keys(error.errors).forEach(key => {
        logger.error(`  - ${key}: ${error.errors[key].message}`);
      });
    }
    process.exit(1);
  }
};

// Run seeder
seedDatabase();
