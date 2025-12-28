const Setting = require("../models/Setting");

// GET /api/settings/admin
exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne({ key: "global" }).lean();
    if (!settings) {
      settings = await Setting.create({ key: "global" });
      settings = settings.toObject();
    }
    res.status(200).json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
};

// PUT /api/settings/admin
exports.updateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      // store
      "storeName",
      "address",
      "phone",
      "email",
      "maintenance",
      "weekdayOpen",
      "weekdayClose",
      "weekendOpen",
      "weekendClose",
      "showClosedNotice",
      "logoPreview",
      // payment
      "codEnabled",
      "stripeEnabled",
      "momoEnabled",
      "bankEnabled",
      "stripeApiKey",
      "momoAccessKey",
      "testMode",
      "currency",
      "taxRate",
      "includeTax",
      // custom methods
      "customMethods",
      // bank transfer
      "bankAccount",
      // shipping
      "shippingStandardEnabled",
      "shippingExpressEnabled",
      "shippingPickupEnabled",
      "shippingStandardFee",
      "shippingExpressFee",
      "shippingPickupFee",
      "shippingBasis",
      "shippingUnit",
      "freeShippingEnabled",
      "freeShippingThreshold",
      "shippingRegions",
    ];

    const update = {};
    allowedFields.forEach((f) => {
      if (Object.prototype.hasOwnProperty.call(req.body, f)) {
        update[f] = req.body[f];
      }
    });

    // Validation: Store Name
    if (
      update.storeName !== undefined &&
      (!update.storeName || !update.storeName.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Tên cửa hàng không được để trống",
      });
    }

    // Validation: Email format
    if (update.email !== undefined && update.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(update.email)) {
        return res.status(400).json({
          success: false,
          message: "Email không hợp lệ",
        });
      }
    }

    // Validation: Phone format
    if (update.phone !== undefined && update.phone) {
      const phoneRegex = /^[-0-9\s+()]+$/;
      if (!phoneRegex.test(update.phone)) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại không hợp lệ",
        });
      }
    }

    // Validation: Time format (HH:MM)
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    const timeFields = [
      "weekdayOpen",
      "weekdayClose",
      "weekendOpen",
      "weekendClose",
    ];
    for (const field of timeFields) {
      if (update[field] !== undefined && !timeRegex.test(update[field])) {
        return res.status(400).json({
          success: false,
          message: `${field} không hợp lệ (định dạng: HH:MM)`,
        });
      }
    }

    // Validation: Tax rate
    if (
      update.taxRate !== undefined &&
      (typeof update.taxRate !== "number" ||
        update.taxRate < 0 ||
        update.taxRate > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Thuế suất phải từ 0 đến 100",
      });
    }

    // Validation: Shipping fees
    const shippingFeeFields = [
      "shippingStandardFee",
      "shippingExpressFee",
      "shippingPickupFee",
    ];
    for (const field of shippingFeeFields) {
      if (
        update[field] !== undefined &&
        (typeof update[field] !== "number" || update[field] < 0)
      ) {
        return res.status(400).json({
          success: false,
          message: "Phí vận chuyển không được âm",
        });
      }
    }

    // Validation: Free shipping threshold
    if (
      update.freeShippingEnabled &&
      update.freeShippingThreshold !== undefined
    ) {
      if (
        typeof update.freeShippingThreshold !== "number" ||
        update.freeShippingThreshold <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Ngưỡng miễn phí vận chuyển phải lớn hơn 0",
        });
      }
    }

    // Validation: Shipping basis
    if (
      update.shippingBasis !== undefined &&
      !["weight", "value"].includes(update.shippingBasis)
    ) {
      return res.status(400).json({
        success: false,
        message: "Cơ sở tính phí vận chuyển không hợp lệ",
      });
    }

    // Validation: Shipping unit
    if (
      update.shippingUnit !== undefined &&
      !["kg", "g"].includes(update.shippingUnit)
    ) {
      return res.status(400).json({
        success: false,
        message: "Đơn vị trọng lượng không hợp lệ",
      });
    }

    // Sanitize customMethods if provided
    if (Array.isArray(update.customMethods)) {
      const sanitizeString = (v) => (typeof v === "string" ? v.trim() : "");
      update.customMethods = update.customMethods
        .filter((m) => m && typeof m === "object")
        .map((m) => ({
          enabled: !!m.enabled,
          provider: sanitizeString(m.provider || "custom"),
          name: sanitizeString(m.name),
          description: sanitizeString(m.description),
          apiKey: sanitizeString(m.apiKey),
          secretKey: sanitizeString(m.secretKey),
          merchantId: sanitizeString(m.merchantId),
        }))
        .filter((m) => m.name); // keep only entries with a name
    }

    // Sanitize bank account
    if (update.bankAccount && typeof update.bankAccount === "object") {
      const s = (v) => (typeof v === "string" ? v.trim() : "");
      update.bankAccount = {
        accountName: s(update.bankAccount.accountName),
        accountNumber: s(update.bankAccount.accountNumber),
        bankName: s(update.bankAccount.bankName),
        branch: s(update.bankAccount.branch),
      };
      // Basic validation when bankEnabled is set to true
      const bankEnabled =
        typeof update.bankEnabled === "boolean"
          ? update.bankEnabled
          : undefined;
      if (bankEnabled) {
        const required = [
          update.bankAccount.accountName,
          update.bankAccount.accountNumber,
          update.bankAccount.bankName,
        ];
        if (required.some((v) => !v)) {
          return res.status(400).json({
            success: false,
            message:
              "Thiếu thông tin tài khoản ngân hàng (Tên, Số tài khoản, Tên ngân hàng)",
          });
        }
      }
    }

    // Sanitize shippingRegions if provided
    if (Array.isArray(update.shippingRegions)) {
      update.shippingRegions = update.shippingRegions
        .filter((r) => r && typeof r === "object" && r.name)
        .map((r) => ({
          name: typeof r.name === "string" ? r.name.trim() : "",
          description:
            typeof r.description === "string" ? r.description.trim() : "",
          fee: typeof r.fee === "number" ? r.fee : 0,
          provinces: Array.isArray(r.provinces)
            ? r.provinces.filter((p) => typeof p === "string" && p)
            : [],
        }));
    }

    const settings = await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: update },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
};
