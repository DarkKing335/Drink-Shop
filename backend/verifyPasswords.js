const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/drink-shop';

// Define User schema inline
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String,
  status: String,
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

// Test accounts with their expected passwords
const testAccounts = [
  { email: 'admin@ued.com', password: 'Admin123!', role: 'admin' },
  { email: 'manager@ued.com', password: 'Manager123!', role: 'manager' },
  { email: 'staff@ued.com', password: 'Staff123!', role: 'staff' },
  { email: 'user@ued.com', password: 'User123!', role: 'customer' },
];

const verifyPasswords = async () => {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected!\n');

    console.log('=' .repeat(70));
    console.log('🔐 PASSWORD VERIFICATION REPORT');
    console.log('='.repeat(70));

    let allValid = true;

    for (const testAccount of testAccounts) {
      console.log(`\n📧 Testing: ${testAccount.email}`);
      console.log('─'.repeat(70));

      // Find user and explicitly select password field
      const user = await User.findOne({ email: testAccount.email }).select('+password');

      if (!user) {
        console.log(`❌ User NOT FOUND in database`);
        allValid = false;
        continue;
      }

      console.log(`   Name:   ${user.name}`);
      console.log(`   Role:   ${user.role} (expected: ${testAccount.role})`);
      console.log(`   Status: ${user.status}`);

      // Check if password field exists
      if (!user.password) {
        console.log(`   ❌ Password field is EMPTY or NULL`);
        allValid = false;
        continue;
      }

      console.log(`   Password Hash: ${user.password.substring(0, 30)}...`);
      console.log(`   Testing password: "${testAccount.password}"`);

      // Verify password using bcrypt
      const isMatch = await bcrypt.compare(testAccount.password, user.password);

      if (isMatch) {
        console.log(`   ✅ PASSWORD CORRECT - Login will work!`);
      } else {
        console.log(`   ❌ PASSWORD INCORRECT - Login will FAIL!`);
        allValid = false;

        // Try to test if it's a plain text password (it shouldn't be)
        if (user.password === testAccount.password) {
          console.log(`   ⚠️  WARNING: Password stored as PLAIN TEXT (SECURITY ISSUE!)`);
        }
      }
    }

    console.log('\n' + '='.repeat(70));
    if (allValid) {
      console.log('✅ ALL PASSWORDS ARE VALID - Login should work for all users!');
    } else {
      console.log('❌ SOME PASSWORDS ARE INVALID - Need to reseed database!');
      console.log('\n🔧 To fix this, run: node scripts/seedUsers.js');
    }
    console.log('='.repeat(70) + '\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

verifyPasswords();
