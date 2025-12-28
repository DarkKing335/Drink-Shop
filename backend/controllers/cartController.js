const Cart = require("../models/Cart");
const Product = require("../models/Product");
const createLogger = require("../utils/logger");
const logger = createLogger("CartController");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} = require("../utils/constants");

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ userId: req.user._id }).populate(
      "items.productId"
    );

    if (!cart) {
      // Create empty cart if doesn't exist
      cart = await Cart.create({
        userId: req.user._id,
        items: [],
      });
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity, size, toppings, sugar, ice } = req.body;

    // Validate required fields
    if (!productId) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.PRODUCT_ID_REQUIRED,
      });
    }

    // Validate quantity
    const qty = parseInt(quantity);
    if (!qty || qty < 1 || qty > 100) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_QUANTITY,
      });
    }

    // Verify product exists and is in stock
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (!product.inStock) {
      return res.status(400).json({
        success: false,
        message: `${product.name} is currently out of stock`,
      });
    }

    // Find existing cart
    let cart = await Cart.findOne({ userId: req.user._id });

    // Prepare normalized toppings for comparison
    const normalizedToppings = (toppings || []).sort();

    // Check if item with same customizations already exists
    let existingItemIndex = -1;
    if (cart) {
      existingItemIndex = cart.items.findIndex((item) => {
        const itemToppings = (item.toppings || []).sort();
        return (
          item.productId.toString() === productId &&
          item.size === size &&
          JSON.stringify(itemToppings) === JSON.stringify(normalizedToppings) &&
          item.sugar === sugar &&
          item.ice === ice
        );
      });
    }

    if (existingItemIndex > -1) {
      // Use atomic update to increment quantity (prevents race conditions)
      cart = await Cart.findOneAndUpdate(
        {
          userId: req.user._id,
          [`items.${existingItemIndex}._id`]: cart.items[existingItemIndex]._id,
        },
        { $inc: { [`items.${existingItemIndex}.quantity`]: qty } },
        { new: true }
      );
    } else {
      // Use atomic $push to add new item (prevents race conditions)
      const newItem = {
        productId,
        quantity: qty,
        size,
        toppings,
        sugar,
        ice,
      };

      cart = await Cart.findOneAndUpdate(
        { userId: req.user._id },
        { $push: { items: newItem } },
        { new: true, upsert: true } // Create cart if doesn't exist
      );
    }

    // Populate product details
    await cart.populate("items.productId");

    res.status(200).json({
      success: true,
      message: "Item added to cart",
      data: cart,
    });
  } catch (error) {
    logger.error("Add to cart error", {
      error: error.message,
      userId: req.user?._id,
    });
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/update/:itemId
// @access  Private
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;

    // ENHANCEMENT: Validate quantity range
    const qty = parseInt(quantity);
    if (!qty || qty < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1",
      });
    }

    if (qty > 100) {
      return res.status(400).json({
        success: false,
        message: "Quantity cannot exceed 100",
      });
    }

    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const item = cart.items.id(req.params.itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    // ENHANCEMENT: Verify product is still in stock
    const product = await Product.findById(item.productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product no longer available",
      });
    }

    if (!product.inStock) {
      return res.status(400).json({
        success: false,
        message: `${product.name} is currently out of stock`,
      });
    }

    item.quantity = qty;
    await cart.save();
    await cart.populate("items.productId");

    logger.info("Cart item updated", { userId: req.user._id, itemId: req.params.itemId, newQuantity: qty });

    res.status(200).json({
      success: true,
      message: "Cart updated",
      data: cart,
    });
  } catch (error) {
    logger.error("Cart update error", { error: error.message, userId: req.user?._id });
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:itemId
// @access  Private
const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item._id.toString() === req.params.itemId
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    cart.items.splice(itemIndex, 1);
    await cart.save();
    await cart.populate("items.productId");

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart/clear
// @access  Private
const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    cart.items = [];
    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart cleared",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  // Alias to match server route name
  removeCartItem: removeFromCart,
  clearCart,
};
