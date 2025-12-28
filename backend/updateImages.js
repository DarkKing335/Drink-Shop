const mongoose = require("mongoose");

// Connect to MongoDB
mongoose.connect("mongodb://mongodb:27017/drink-shop", {
  serverSelectionTimeoutMS: 5000,
});

const Product = require("./models/Product");

async function updateProductImages() {
  try {
    // Update each product with a working placeholder image
    const updates = [
      {
        name: "Cà Phê Đen Đá",
        image: "https://picsum.photos/400/300?random=1",
      },
      {
        name: "Trà Sữa Trân Châu",
        image: "https://picsum.photos/400/300?random=2",
      },
      { name: "Sinh Tố Bơ", image: "https://picsum.photos/400/300?random=3" },
      { name: "Nước Ép Cam", image: "https://picsum.photos/400/300?random=4" },
      { name: "Trà Ô Long", image: "https://picsum.photos/400/300?random=5" },
    ];

    for (const update of updates) {
      await Product.updateOne(
        { name: update.name },
        { $set: { image: update.image } }
      );
      console.log(`Updated ${update.name}`);
    }

    console.log("All product images updated successfully");
    process.exit(0);
  } catch (error) {
    console.error("Error updating products:", error);
    process.exit(1);
  }
}

updateProductImages();
