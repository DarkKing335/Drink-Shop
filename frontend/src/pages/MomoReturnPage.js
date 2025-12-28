import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { paymentApi, orderApi } from "../services/api";
import { useCart } from "../context/CartContext";
import createLogger from "../utils/logger";

const logger = createLogger("MomoReturnPage");

const MomoReturnPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const [status, setStatus] = useState("loading"); // loading, success, error
  const [message, setMessage] = useState("");
  const [orderIdFinal, setOrderIdFinal] = useState(null);

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        // Extract MOMO callback parameters
        const partnerCode = searchParams.get("partnerCode");
        const momoOrderId = searchParams.get("orderId"); // MOMO's order ID
        const requestId = searchParams.get("requestId");
        const amount = searchParams.get("amount");
        const orderInfo = searchParams.get("orderInfo");
        const orderType = searchParams.get("orderType");
        const transId = searchParams.get("transId");
        const resultCode = parseInt(searchParams.get("resultCode"), 10);
        const message = searchParams.get("message");
        const payType = searchParams.get("payType");
        const responseTime = searchParams.get("responseTime");
        const extraData = searchParams.get("extraData");

        logger.info("MOMO callback received:", {
          momoOrderId,
          resultCode,
          message,
          transId,
        });

        logger.info("STEP 1: Checking result code...");
        // Check if payment was successful
        if (resultCode === 0) {
          logger.info("✓ STEP 1 PASSED: Payment resultCode = 0 (success)");
          logger.info("STEP 2: Verifying payment with backend...");

          // Verify payment status with backend
          try {
            const statusResponse = await paymentApi.checkMomoStatus(
              momoOrderId
            );
            logger.info("Backend verification response:", statusResponse);

            if (
              statusResponse.success &&
              statusResponse.data.resultCode === 0
            ) {
              logger.info("✓ STEP 2 PASSED: Backend verified payment success");
              logger.info("STEP 3: Decoding extraData...");

              // Decode extraData to get order information
              let orderDataFromMomo = null;
              if (extraData) {
                try {
                  logger.info("extraData exists, length:", extraData.length);
                  const decodedString = decodeURIComponent(
                    escape(atob(extraData))
                  );
                  logger.info(
                    "Decoded string:",
                    decodedString.substring(0, 100) + "..."
                  );
                  orderDataFromMomo = JSON.parse(decodedString);
                  logger.info(
                    "✓ STEP 3 PASSED: Successfully decoded order data"
                  );
                  logger.info(
                    "Order data keys:",
                    Object.keys(orderDataFromMomo)
                  );
                } catch (e) {
                  logger.error(
                    "✗ STEP 3 FAILED: Failed to decode extraData:",
                    e
                  );
                  logger.error("extraData value:", extraData);
                }
              } else {
                logger.warn("✗ STEP 3 SKIPPED: No extraData in callback");
              }

              // Create order directly from frontend (since MOMO callback can't reach localhost)
              if (orderDataFromMomo) {
                try {
                  logger.info(
                    "STEP 4: Creating order via confirmMomoOrder API..."
                  );
                  logger.info("Request payload:", {
                    hasOrderData: !!orderDataFromMomo,
                    momoOrderId,
                    momoTransactionId: transId,
                    amount,
                    itemCount: orderDataFromMomo.items?.length,
                  });

                  // Call backend to create/confirm MOMO order
                  const confirmResponse = await orderApi.confirmMomoOrder({
                    orderData: orderDataFromMomo,
                    momoOrderId: momoOrderId,
                    momoTransactionId: transId,
                    amount: amount,
                  });

                  logger.info(
                    "✓ STEP 4: confirmMomoOrder API response:",
                    confirmResponse
                  );

                  if (confirmResponse.success && confirmResponse.data) {
                    const order = confirmResponse.data;
                    logger.info("✓ STEP 4 PASSED: Order created successfully");
                    logger.info("Order ID:", order.orderId);
                    logger.info("STEP 5: Clearing cart...");

                    // Clear cart after successful payment
                    await clearCart();
                    logger.info("✓ STEP 5 PASSED: Cart cleared");

                    logger.info(
                      "STEP 6: Setting success state and redirecting..."
                    );
                    setStatus("success");
                    setMessage("Thanh toán thành công!");
                    setOrderIdFinal(order.orderId);

                    // Redirect to order success page
                    logger.info(
                      `Redirecting to /order-success/${order.orderId} in 1.5s`
                    );
                    setTimeout(() => {
                      logger.info("✓ STEP 6: Executing redirect NOW");
                      navigate(`/order-success/${order.orderId}`);
                    }, 1500);
                  } else {
                    logger.error(
                      "✗ STEP 4 FAILED: confirmResponse missing success or data"
                    );
                    logger.error("Response:", confirmResponse);
                    throw new Error(
                      "Failed to create order - invalid response"
                    );
                  }
                } catch (orderError) {
                  logger.error("✗ STEP 4 EXCEPTION: Error creating order");
                  logger.error("Error details:", orderError);
                  logger.error("Error message:", orderError.message);
                  logger.error("Error stack:", orderError.stack);

                  // Still clear cart as payment was successful
                  await clearCart();

                  setStatus("success");
                  setMessage(
                    "Thanh toán thành công! Đơn hàng đang được xử lý."
                  );
                  setTimeout(() => {
                    navigate("/orders");
                  }, 2000);
                }
              } else {
                // No order data in extraData - fallback
                logger.warn(
                  "✗ FLOW BROKEN: No order data available after decode"
                );
                await clearCart();
                setStatus("success");
                setMessage("Thanh toán thành công!");
                setTimeout(() => {
                  navigate("/orders");
                }, 2000);
              }
            } else {
              throw new Error("Payment verification failed");
            }
          } catch (error) {
            logger.error("Payment verification error:", error);
            setStatus("error");
            setMessage(
              "Không thể xác minh thanh toán. Vui lòng liên hệ hỗ trợ."
            );
          }
        } else {
          // Payment failed or cancelled
          logger.warn("Payment failed:", { resultCode, message });
          setStatus("error");
          setMessage(message || "Thanh toán thất bại. Vui lòng thử lại.");
        }
      } catch (error) {
        logger.error("Error processing MOMO callback:", error);
        setStatus("error");
        setMessage("Có lỗi xảy ra khi xử lý thanh toán. Vui lòng thử lại.");
      }
    };

    verifyPayment();
  }, [searchParams, navigate]);

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-background-light">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-[#d0e7d9] bg-white p-8 text-center shadow-lg">
            {status === "loading" && (
              <>
                <div className="mb-6 flex justify-center">
                  <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                </div>
                <h2 className="mb-2 text-2xl font-bold text-[#0e1b13]">
                  Đang xác minh thanh toán
                </h2>
                <p className="text-gray-600">Vui lòng chờ trong giây lát...</p>
              </>
            )}

            {status === "success" && (
              <>
                <div className="mb-6 flex justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
                    <span className="material-symbols-outlined text-5xl text-green-600">
                      check_circle
                    </span>
                  </div>
                </div>
                <h2 className="mb-2 text-2xl font-bold text-[#0e1b13]">
                  Thanh toán thành công!
                </h2>
                <p className="mb-6 text-gray-600">{message}</p>
                <p className="text-sm text-gray-500">
                  Đang chuyển đến trang đơn hàng...
                </p>
              </>
            )}

            {status === "error" && (
              <>
                <div className="mb-6 flex justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
                    <span className="material-symbols-outlined text-5xl text-red-600">
                      error
                    </span>
                  </div>
                </div>
                <h2 className="mb-2 text-2xl font-bold text-[#0e1b13]">
                  Thanh toán thất bại
                </h2>
                <p className="mb-6 text-gray-600">{message}</p>
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <button
                    onClick={() => navigate("/products")}
                    className="rounded-lg bg-primary px-6 py-3 font-bold text-black hover:bg-opacity-90"
                  >
                    Tiếp tục mua sắm
                  </button>
                  <button
                    onClick={() => navigate("/orders")}
                    className="rounded-lg border border-[#d0e7d9] bg-white px-6 py-3 font-bold text-[#0e1b13] hover:bg-gray-50"
                  >
                    Xem đơn hàng
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MomoReturnPage;
