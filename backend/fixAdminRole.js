const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://admin:%40%40Vippro123@bangued.lbvkls8.mongodb.net/drink-shop';

async function fixAdminRole() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to database\n');

    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));

    // Find admin user
    const admin = await User.findOne({ email: 'admin@ued.com' });
    console.log('Current admin role:', admin.role);
    console.log('Type:', typeof admin.role);

    // Update to capitalized
    await User.updateOne(
      { email: 'admin@ued.com' },
      { $set: { role: 'Admin' } }
    );

    // Verify
    const updated = await User.findOne({ email: 'admin@ued.com' });
    console.log('\nUpdated admin role:', updated.role);

    // Update all users
    await User.updateMany({ email: 'manager@ued.com' }, { $set: { role: 'Manager' } });
    await User.updateMany({ email: 'staff@ued.com' }, { $set: { role: 'Staff' } });
    await User.updateMany({ email: { $regex: '@ued.com$' }, role: { $ne: 'Admin' } }, { $set: { role: 'User' } }, { multi: false });

    console.log('\n✅ All roles updated!');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixAdminRole();
