#!/usr/bin/env node
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const User = require('../models/User');
const bcrypt = require('bcryptjs');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI not set in backend/.env');
    process.exit(1);
  }

  const [,, identifier, newPassword] = process.argv;
  if (!identifier || !newPassword) {
    console.error('Usage: node resetAdminPassword.js <email|userId> <newPassword>');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });

    const query = identifier.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: identifier }
      : { email: identifier.toLowerCase() };

    const user = await User.findOne(query).select('+password');
    if (!user) {
      console.error('User not found for', identifier);
      process.exit(2);
    }

    // Validate password strength (same policy as controllers)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      console.error('New password does not meet strength requirements');
      process.exit(3);
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    console.log('Password updated for user:', user.email || user._id);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

main();
