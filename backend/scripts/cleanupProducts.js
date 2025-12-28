const mongoose = require('mongoose');
const Product = require('../models/Product');
require('dotenv').config();

const PRODUCTS_TO_KEEP = [
  'Cà Phê Đen Đá',
  'Bạc xỉu',
  'Trà Sữa Truyền Thống',
  'Trân Châu Đường Đen',
  'Nước Ép Dâu',
  'Nước Ép Cam',
  'Sinh Tố Bơ',
  'Sinh Tố Xoài'
];

async function cleanupProducts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Find all products
    const allProducts = await Product.find({});
    console.log(`📊 Total products in database: ${allProducts.length}`);

    // Delete products not in keep list
    const result = await Product.deleteMany({
      name: { $nin: PRODUCTS_TO_KEEP }
    });

    console.log(`🗑️  Deleted ${result.deletedCount} products`);

    // Show remaining products
    const remainingProducts = await Product.find({}).select('name price');
    console.log(`\n✅ Remaining ${remainingProducts.length} products:`);
    remainingProducts.forEach((p, i) => {
      console.log(`   ${i + 1}. ${p.name} - ${p.price.toLocaleString('vi-VN')}đ`);
    });

    await mongoose.connection.close();
    console.log('\n✅ Cleanup completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

cleanupProducts();
