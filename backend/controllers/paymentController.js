const crypto = require("crypto");
const axios = require("axios");
const Order = require("../models/Order");
const createLogger = require("../utils/logger");
const logger = createLogger("PaymentController");
const {
  HTTP_STATUS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  BUSINESS_RULES,
} = require("../utils/constants");

// @desc    Create MoMo payment
// @route   POST /api/payment/momo
// @access  Public
exports.createMomoPayment = async (req, res) => {
  try {
    const { amount, orderInfo, orderData } = req.body;

    // Validate required fields
    if (!amount || !orderInfo) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.REQUIRED_FIELD,
        details: "Amount and orderInfo are required",
      });
    }

    // Validate amount is a positive number
    const numAmount = Number(amount);
    const MAX_PAYMENT_AMOUNT = 50000000; // 50 million VND
    if (
      isNaN(numAmount) ||
      numAmount < BUSINESS_RULES.MIN_ORDER_AMOUNT ||
      numAmount > MAX_PAYMENT_AMOUNT
    ) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: `Amount must be between ${BUSINESS_RULES.MIN_ORDER_AMOUNT} and ${MAX_PAYMENT_AMOUNT} VND`,
      });
    }

    // MoMo credentials from environment
    const partnerCode = process.env.MOMO_PARTNER_CODE || "MOMO";
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
    const secretKey =
      process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";

    // Generate unique IDs
    const requestId = partnerCode + new Date().getTime();
    const orderId = requestId;

    // URLs
    const redirectUrl =
      process.env.MOMO_REDIRECT_URL ||
      `${
        process.env.FRONTEND_URL || "http://localhost:3000"
      }/momo-return`; // Fixed: changed from /order-confirmation to /momo-return
    const ipnUrl =
      process.env.MOMO_IPN_URL ||
      `${
        process.env.BACKEND_URL || "http://localhost:5002"
      }/api/payment/momo/callback`;

    const requestType = "captureWallet";
    const extraData = orderData
      ? Buffer.from(JSON.stringify(orderData)).toString("base64")
      : "";

    // Create raw signature
    const rawSignature =
      "accessKey=" +
      accessKey +
      "&amount=" +
      amount +
      "&extraData=" +
      extraData +
      "&ipnUrl=" +
      ipnUrl +
      "&orderId=" +
      orderId +
      "&orderInfo=" +
      orderInfo +
      "&partnerCode=" +
      partnerCode +
      "&redirectUrl=" +
      redirectUrl +
      "&requestId=" +
      requestId +
      "&requestType=" +
      requestType;

    // Generate signature using HMAC SHA256
    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    // Request body for MoMo API
    const requestBody = {
      partnerCode,
      accessKey,
      requestId,
      amount: amount.toString(),
      orderId,
      orderInfo,
      redirectUrl,
      ipnUrl,
      extraData,
      requestType,
      signature,
      lang: "vi",
    };

    // MoMo API endpoint
    const momoApiUrl =
      process.env.MOMO_API_URL ||
      "https://test-payment.momo.vn/v2/gateway/api/create";

    logger.info("Sending MoMo payment request", {
      orderId,
      amount,
      orderInfo,
    });

    // Call MoMo API
    const response = await axios.post(momoApiUrl, requestBody, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    logger.info("MoMo API response received", {
      resultCode: response.data.resultCode,
      orderId,
    });

    // Check response
    if (response.data.resultCode === 0) {
      return res.status(HTTP_STATUS.OK).json({
        success: true,
        message: SUCCESS_MESSAGES.PAYMENT_SUCCESS,
        data: {
          payUrl: response.data.payUrl,
          orderId: orderId,
          requestId: requestId,
        },
      });
    } else {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: response.data.message || ERROR_MESSAGES.PAYMENT_FAILED,
        errorCode: response.data.resultCode,
      });
    }
  } catch (error) {
    logger.error("MoMo payment error", {
      error: error.message,
      orderId,
      requestId: req.requestId,
    });
    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
      requestId: req.requestId,
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// @desc    MoMo IPN (Instant Payment Notification) callback
// @route   POST /api/payment/momo/callback
// @access  Public (MoMo server)
exports.momoCallback = async (req, res) => {
  try {
    logger.info("MoMo callback received", {
      orderId: req.body.orderId,
      resultCode: req.body.resultCode,
    });

    const {
      partnerCode,
      orderId,
      requestId,
      amount,
      orderInfo,
      orderType,
      transId,
      resultCode,
      message,
      payType,
      responseTime,
      extraData,
      signature,
    } = req.body;

    // Verify signature
    const secretKey =
      process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";

    const rawSignature =
      "accessKey=" +
      accessKey +
      "&amount=" +
      amount +
      "&extraData=" +
      extraData +
      "&message=" +
      message +
      "&orderId=" +
      orderId +
      "&orderInfo=" +
      orderInfo +
      "&orderType=" +
      orderType +
      "&partnerCode=" +
      partnerCode +
      "&payType=" +
      payType +
      "&requestId=" +
      requestId +
      "&responseTime=" +
      responseTime +
      "&resultCode=" +
      resultCode +
      "&transId=" +
      transId;

    const checkSignature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    if (signature !== checkSignature) {
      logger.error("Invalid signature from MoMo callback", {
        orderId,
        requestId: req.requestId,
      });
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: ERROR_MESSAGES.INVALID_INPUT,
        details: "Invalid payment signature",
      });
    }

    // Process payment result
    if (resultCode === 0) {
      // Payment successful
      logger.info("Payment successful", {
        orderId,
        transId,
        amount,
      });

      // If extraData contains order information, create the order with validation
      if (extraData) {
        try {
          const orderData = JSON.parse(
            Buffer.from(extraData, "base64").toString()
          );

          const orderService = require("../services/orderService");

          // Ensure required fields exist before creation
          const normalizedOrder = {
            ...(orderData || {}),
            paymentMethod: "momo",
            paymentStatus: "paid",
            momoTransactionId: transId,
            momoOrderId: orderId,
          };

          const order = await orderService.createOrder(
            normalizedOrder,
            normalizedOrder.userId || null
          );

          logger.info("Order created from MoMo callback", {
            orderId: order._id,
          });
        } catch (err) {
          logger.error("Error creating order from MoMo callback", {
            error: err.message,
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Payment processed successfully",
      });
    } else {
      // Payment failed
      logger.warn("Payment failed", {
        orderId,
        resultCode,
        message,
      });

      return res.status(200).json({
        success: true,
        message: "Payment failed notification received",
      });
    }
  } catch (error) {
    logger.error("MoMo callback error", { error: error.message });
    return res.status(500).json({
      success: false,
      message: "Error processing callback",
    });
  }
};

// @desc    Check MoMo payment status
// @route   GET /api/payment/momo/status/:orderId
// @access  Public
exports.checkMomoPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;

    const partnerCode = process.env.MOMO_PARTNER_CODE || "MOMO";
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
    const secretKey =
      process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";

    const requestId = partnerCode + new Date().getTime();

    // Create raw signature for status check
    const rawSignature =
      "accessKey=" +
      accessKey +
      "&orderId=" +
      orderId +
      "&partnerCode=" +
      partnerCode +
      "&requestId=" +
      requestId;

    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    const requestBody = {
      partnerCode,
      accessKey,
      requestId,
      orderId,
      signature,
      lang: "vi",
    };

    // MoMo query API endpoint
    const momoQueryUrl =
      process.env.MOMO_QUERY_URL ||
      "https://test-payment.momo.vn/v2/gateway/api/query";

    const response = await axios.post(momoQueryUrl, requestBody, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    logger.error("MoMo status check error", { error: error.message });
    return res.status(500).json({
      success: false,
      message: "Error checking payment status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
