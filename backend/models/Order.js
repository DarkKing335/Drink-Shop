const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: false, // Allow null for MoMo paid orders with missing product refs
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  size: String,
  toppings: [String],
  sugar: String, // Changed from Number to String (e.g., "normal", "less", "more", "50%", "100%")
  ice: String, // Changed from Number to String (e.g., "normal", "less", "more", "50%", "100%")
  image: {
    type: String,
    default: null,
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      // Remove index: true here to avoid duplicate with schema.index()
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    email: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    items: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
    },
    discount: {
      type: Number,
      default: 0,
    },
    promotionCode: {
      type: String,
      default: null,
    },
    tax: {
      type: Number,
      default: 0,
    },
    shippingFee: {
      type: Number,
      default: 30000,
    },
    total: {
      type: Number,
      required: true,
    },
    shippingAddress: {
      street: {
        type: String,
        required: true,
      },
      ward: String,
      district: String,
      city: {
        type: String,
        required: true,
      },
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipping",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      required: true,
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    momoTransactionId: {
      type: String,
      default: null,
    },
    momoOrderId: {
      type: String,
      default: null,
    },
    notes: String,
  },
  {
    timestamps: true,
  }
);

// Generate unique order ID
orderSchema.pre("save", async function () {
  if (!this.orderId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.orderId = `ORD-${timestamp}${random}`;
  }
});

// Indexes for performance
orderSchema.index({ orderId: 1 }, { unique: true }); // Unique index here instead of in schema definition
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ email: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ momoTransactionId: 1 });
orderSchema.index({ momoOrderId: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
