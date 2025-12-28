const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://admin:%40%40Vippro123@bangued.lbvkls8.mongodb.net/drink-shop?retryWrites=true';

const checkUsers = async () => {
  try {
    console.log('Connecting to MongoDB Atlas (drink-shop database)...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected!\n');

    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    
    // Find @ued.com users
    const uedUsers = await User.find({ email: { $regex: '@ued\\.com$' } }, { password: 0 });
    console.log(`📧 Found ${uedUsers.length} @ued.com users:`);
    uedUsers.forEach(user => {
      console.log(`  - ${user.email} (${user.role || 'N/A'}) - Status: ${user.status || 'N/A'}`);
    });

    // Try to find admin specifically
    console.log('\n🔍 Searching for admin@ued.com...');
    const admin = await User.findOne({ email: 'admin@ued.com' });
    if (admin) {
      console.log('✅ Found admin user:');
      console.log('   Email:', admin.email);
      console.log('   Role:', admin.role);
      console.log('   Status:', admin.status);
      console.log('   Password field exists:', !!admin.password);
    } else {
      console.log('❌ admin@ued.com NOT FOUND!');
    }

    // List ALL users
    console.log('\n👥 All users in database:');
    const allUsers = await User.find({}, { password: 0 });
    allUsers.forEach(user => {
      console.log(`  - ${user.email} (${user.role || 'N/A'})`);
    });

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Check failed:', error.message);
    process.exit(1);
  }
};

checkUsers();
