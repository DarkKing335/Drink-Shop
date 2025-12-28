const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = 'mongodb+srv://admin:%40%40Vippro123@bangued.lbvkls8.mongodb.net/drink-shop?retryWrites=true';

const testLogin = async () => {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected!\n');

    // Define User schema with comparePassword method
    const userSchema = new mongoose.Schema({
      name: String,
      email: String,
      password: String,
      role: String,
      status: String,
    }, { timestamps: true });

    userSchema.methods.comparePassword = async function(candidatePassword) {
      return await bcrypt.compare(candidatePassword, this.password);
    };

    const User = mongoose.model('User', userSchema);
    
    // Test login for admin@ued.com
    const testEmail = 'admin@ued.com';
    const testPassword = 'Admin123!';
    
    console.log(`🔐 Testing login for: ${testEmail}`);
    console.log(`   Password: ${testPassword}\n`);
    
    const user = await User.findOne({ email: testEmail }).select('+password');
    
    if (!user) {
      console.log('❌ User not found!');
      process.exit(1);
    }
    
    console.log('✅ User found:');
    console.log('   Email:', user.email);
    console.log('   Role:', user.role);
    console.log('   Status:', user.status);
    console.log('   Password hash (first 20 chars):', user.password.substring(0, 20) + '...');
    
    // Test password comparison
    console.log('\n🔍 Testing password comparison...');
    const isMatch = await user.comparePassword(testPassword);
    
    if (isMatch) {
      console.log('✅ PASSWORD MATCH! Login should work.');
    } else {
      console.log('❌ PASSWORD MISMATCH! This is the problem.');
      
      // Try to manually test
      console.log('\n🔧 Manually testing bcrypt comparison...');
      const manualMatch = await bcrypt.compare(testPassword, user.password);
      console.log('   Manual bcrypt result:', manualMatch);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error);
    process.exit(1);
  }
};

testLogin();
