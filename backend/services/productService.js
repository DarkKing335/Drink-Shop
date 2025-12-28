const Product = require("../models/Product");

async function getProducts(query = {}, { page = 1, limit = 20 } = {}) {
  const filter = { deletedAt: null };

  if (query.category) filter.category = query.category;
  if (query.inStock !== undefined)
    filter.inStock = query.inStock === "true" || query.inStock === true;

  let mongoQuery = Product.find(filter);

  if (query.q) {
    // basic text search or regex fallback
    mongoQuery = Product.find({ ...filter, $text: { $search: query.q } });
  }

  // Add sorting
  let sortOption = {};
  if (query.sort) {
    switch (query.sort) {
      case 'price-asc':
        sortOption = { price: 1 };
        break;
      case 'price-desc':
        sortOption = { price: -1 };
        break;
      case 'name-asc':
        sortOption = { name: 1 };
        break;
      case 'name-desc':
        sortOption = { name: -1 };
        break;
      case 'oldest':
        sortOption = { createdAt: 1 };
        break;
      case 'newest':
      default:
        sortOption = { createdAt: -1 };
        break;
    }
  } else {
    sortOption = { createdAt: -1 }; // Default: newest first
  }

  const total = await Product.countDocuments(filter);
  const skip = (page - 1) * limit;

  const products = await mongoQuery
    .sort(sortOption)
    .skip(skip)
    .limit(parseInt(limit))
    .lean();

  const pages = Math.max(1, Math.ceil(total / limit));

  return { products, pagination: { total, page, pages, limit } };
}

async function getProductById(id) {
  const product = await Product.findById(id).lean();
  if (!product) {
    const err = new Error("Product not found");
    err.code = "PRODUCT_NOT_FOUND";
    throw err;
  }
  return product;
}

async function createProduct(data, user) {
  const created = await Product.create(data);
  return created;
}

async function updateProduct(id, updateData, user) {
  const updated = await Product.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) {
    const err = new Error("Product not found");
    err.code = "PRODUCT_NOT_FOUND";
    throw err;
  }
  return updated;
}

async function deleteProduct(id, user) {
  const product = await Product.findById(id);
  if (!product) {
    const err = new Error("Product not found");
    err.code = "PRODUCT_NOT_FOUND";
    throw err;
  }

  if (product.deletedAt) {
    const err = new Error("Product has already been deleted");
    err.code = "PRODUCT_DELETED";
    throw err;
  }

  product.deletedAt = new Date();
  if (user?._id) {
    product.deletedBy = user._id;
  }
  // Skip validation to allow deleting products with old category values
  await product.save({ validateBeforeSave: false });

  return product.toObject();
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
