const mongoose = require("mongoose");

const CustomMethodSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    provider: { type: String, default: "custom" },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    apiKey: { type: String, default: "" },
    secretKey: { type: String, default: "" },
    merchantId: { type: String, default: "" },
  },
  { _id: false }
);

const BankAccountSchema = new mongoose.Schema(
  {
    accountName: { type: String, default: "" },
    accountNumber: { type: String, default: "" },
    bankName: { type: String, default: "" },
    branch: { type: String, default: "" },
  },
  { _id: false }
);

const ShippingRegionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: "" },
    fee: { type: Number, default: 0 },
    provinces: { type: [String], default: [] },
  },
  { _id: false }
);

const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true, index: true },

    // Store info
    storeName: { type: String, default: "The Coffee House" },
    address: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    maintenance: { type: Boolean, default: false },
    weekdayOpen: { type: String, default: "08:00" },
    weekdayClose: { type: String, default: "22:00" },
    weekendOpen: { type: String, default: "09:00" },
    weekendClose: { type: String, default: "23:00" },
    showClosedNotice: { type: Boolean, default: false },
    logoPreview: { type: String, default: "" },

    // Payment
    codEnabled: { type: Boolean, default: true },
    stripeEnabled: { type: Boolean, default: false },
    momoEnabled: { type: Boolean, default: false },
    bankEnabled: { type: Boolean, default: false },

    stripeApiKey: { type: String, default: "" },
    momoAccessKey: { type: String, default: "" },
    testMode: { type: Boolean, default: false },

    currency: { type: String, default: "VND" },
    taxRate: { type: Number, default: 10 },
    includeTax: { type: Boolean, default: true },
    customMethods: { type: [CustomMethodSchema], default: [] },
    bankAccount: { type: BankAccountSchema, default: {} },
    // Shipping
    shippingStandardEnabled: { type: Boolean, default: true },
    shippingExpressEnabled: { type: Boolean, default: true },
    shippingPickupEnabled: { type: Boolean, default: false },
    shippingStandardFee: { type: Number, default: 20000 },
    shippingExpressFee: { type: Number, default: 40000 },
    shippingPickupFee: { type: Number, default: 0 },
    shippingBasis: {
      type: String,
      enum: ["weight", "value"],
      default: "weight",
    },
    shippingUnit: { type: String, enum: ["kg", "g"], default: "kg" },
    freeShippingEnabled: { type: Boolean, default: false },
    freeShippingThreshold: { type: Number, default: 500000 },
    shippingRegions: { type: [ShippingRegionSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Setting", SettingSchema);
