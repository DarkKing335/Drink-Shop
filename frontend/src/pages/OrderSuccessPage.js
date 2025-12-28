import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { orderApi } from "../services/api";
import createLogger from "../utils/logger";

const logger = createLogger("OrderSuccessPage");

const OrderSuccessPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        logger.info("Fetching order:", orderId);

        const response = await orderApi.getOrderById(orderId);

        if (response.success && response.data) {
          setOrder(response.data);
          logger.info("Order fetched successfully:", response.data);
        } else {
          throw new Error("Failed to fetch order");
        }
      } catch (err) {
        logger.error("Error fetching order:", err);
        setError(
          err.response?.data?.message || "Không thể tải thông tin đơn hàng"
        );
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    } else {
      setError("Không tìm thấy mã đơn hàng");
      setLoading(false);
    }
  }, [orderId]);

  const handleCopyOrderId = async () => {
    if (!order?.orderId) return;

    try {
      // Modern clipboard API (requires HTTPS)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(order.orderId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback for older browsers or HTTP
        const textarea = document.createElement("textarea");
        textarea.value = order.orderId;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const success = document.execCommand("copy");
        document.body.removeChild(textarea);

        if (success) {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } else {
          logger.warn("Copy failed - fallback method unsuccessful");
        }
      }
    } catch (error) {
      logger.error("Failed to copy order ID:", error);
      // Silently fail - user can still manually copy
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getEstimatedDeliveryDate = () => {
    if (!order) return null;
    const orderDate = new Date(order.createdAt);
    const deliveryDate = new Date(orderDate);
    deliveryDate.setDate(deliveryDate.getDate() + 3); // 3 days estimate
    return deliveryDate;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background-light">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
          <p className="text-gray-600">Đang tải thông tin đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background-light">
        <div className="text-center max-w-md px-4">
          <div className="mb-6">
            <span className="material-symbols-outlined text-red-500 !text-6xl">
              error
            </span>
          </div>
          <h2 className="text-2xl font-bold text-[#0e1b13] mb-4">
            Có lỗi xảy ra
          </h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/orders"
              className="px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90"
            >
              Xem đơn hàng của tôi
            </Link>
            <Link
              to="/products"
              className="px-6 py-3 bg-gray-200 text-[#0e1b13] font-bold rounded-lg hover:bg-gray-300"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const deliveryDate = getEstimatedDeliveryDate();

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-background-light">
      <div className="flex h-full grow flex-col">
        {/* Main Content */}
        <main className="flex-1 px-4 py-8 sm:px-6 md:px-8 lg:py-12">
          <div className="mx-auto max-w-4xl">
            {/* Success Message */}
            <div className="flex flex-col items-center text-center mb-12">
              <div className="flex items-center justify-center size-16 rounded-full bg-primary/20 text-primary mb-4">
                <span className="material-symbols-outlined !text-4xl">
                  check_circle
                </span>
              </div>
              <p className="text-[#0e1b13] text-4xl font-black leading-tight tracking-[-0.033em]">
                Đặt hàng thành công!
              </p>
              <p className="text-gray-500 text-base font-normal leading-normal mt-3 max-w-xl">
                Cảm ơn bạn đã tin tưởng và đặt hàng. Chúng tôi đã ghi nhận đơn
                hàng của bạn.
              </p>

              {/* Order ID */}
              <p className="text-gray-500 text-sm font-normal leading-normal pb-3 pt-8">
                Mã đơn hàng của bạn là:
              </p>
              <div className="flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2">
                <h3 className="text-[#0e1b13] tracking-light text-xl font-bold leading-tight">
                  #{order.orderId}
                </h3>
                <button
                  onClick={handleCopyOrderId}
                  className="text-gray-500 hover:text-primary transition-colors"
                  title="Sao chép mã đơn hàng"
                >
                  <span className="material-symbols-outlined !text-lg">
                    {copied ? "check" : "content_copy"}
                  </span>
                </button>
              </div>
              {copied && (
                <p className="text-sm text-primary mt-2">Đã sao chép!</p>
              )}
            </div>

            {/* Order Details */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {/* Left: Order Summary */}
              <div className="lg:col-span-3">
                <h4 className="text-lg font-bold text-[#0e1b13] mb-4">
                  Tóm tắt đơn hàng
                </h4>
                <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6">
                  {/* Order Items */}
                  {order.items &&
                    order.items.map((item, index) => (
                      <React.Fragment
                        key={item._id || item.productId || `item-${index}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="size-16 flex-shrink-0 bg-gray-200 rounded-lg flex items-center justify-center overflow-hidden">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = "none";
                                  e.target.nextSibling.style.display = "block";
                                }}
                              />
                            ) : null}
                            <span
                              className="material-symbols-outlined text-gray-400"
                              style={{ display: item.image ? "none" : "block" }}
                            >
                              local_cafe
                            </span>
                          </div>
                          <div className="flex-1">
                            <p className="font-bold text-[#0e1b13]">
                              {item.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              Số lượng: {item.quantity}
                            </p>
                            {item.size && (
                              <p className="text-xs text-gray-500">
                                Size: {item.size}
                              </p>
                            )}
                          </div>
                          <p className="font-semibold text-[#0e1b13]">
                            {(item.price * item.quantity).toLocaleString(
                              "vi-VN"
                            )}
                            đ
                          </p>
                        </div>
                        {index < order.items.length - 1 && (
                          <div className="border-t border-dashed border-gray-200"></div>
                        )}
                      </React.Fragment>
                    ))}

                  {/* Price Summary */}
                  <div className="border-t border-solid border-gray-200 pt-4 mt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <p className="text-gray-500">Tổng tiền hàng</p>
                      <p className="text-[#0e1b13]">
                        {order.subtotal.toLocaleString("vi-VN")}đ
                      </p>
                    </div>
                    <div className="flex justify-between text-sm">
                      <p className="text-gray-500">Phí vận chuyển</p>
                      <p className="text-[#0e1b13]">
                        {order.shippingFee.toLocaleString("vi-VN")}đ
                      </p>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <p className="text-gray-500">Giảm giá</p>
                        <p className="text-primary">
                          -{order.discount.toLocaleString("vi-VN")}đ
                        </p>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold">
                      <p className="text-[#0e1b13]">Tổng cộng</p>
                      <p className="text-[#0e1b13]">
                        {order.total.toLocaleString("vi-VN")}đ
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Shipping Info & Delivery */}
              <div className="lg:col-span-2 space-y-6">
                {/* Shipping Address */}
                <div>
                  <h4 className="text-lg font-bold text-[#0e1b13] mb-4">
                    Thông tin giao hàng
                  </h4>
                  <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm space-y-2 text-gray-600">
                    <p className="font-semibold text-[#0e1b13]">
                      {order.shippingAddress?.fullName || "Khách hàng"}
                    </p>
                    <p>{order.phone}</p>
                    <p>
                      {order.shippingAddress?.street},{" "}
                      {order.shippingAddress?.ward},{" "}
                      {order.shippingAddress?.district},{" "}
                      {order.shippingAddress?.city}
                    </p>
                  </div>
                </div>

                {/* Delivery Estimate */}
                <div>
                  <h4 className="text-lg font-bold text-[#0e1b13] mb-4">
                    Thời gian giao hàng dự kiến
                  </h4>
                  <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm">
                    <p className="font-semibold text-base text-[#0e1b13]">
                      {deliveryDate && formatDate(deliveryDate)}
                    </p>
                    <p className="text-gray-500">trong khoảng 10:00 - 18:00</p>
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <h4 className="text-lg font-bold text-[#0e1b13] mb-4">
                    Phương thức thanh toán
                  </h4>
                  <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm">
                    <p className="font-semibold text-base text-[#0e1b13]">
                      {order.paymentMethod === "cod"
                        ? "Thanh toán khi nhận hàng (COD)"
                        : order.paymentMethod === "momo"
                        ? "MoMo"
                        : order.paymentMethod}
                    </p>
                    <p className="text-gray-500">
                      {order.paymentStatus === "paid"
                        ? "Đã thanh toán"
                        : "Chưa thanh toán"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/orders"
                className="flex w-full sm:w-auto min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-11 px-6 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-all"
              >
                <span className="truncate">Xem Lịch sử Đơn hàng</span>
              </Link>
              <Link
                to="/products"
                className="flex w-full sm:w-auto min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-11 px-6 bg-gray-200 text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-gray-300 transition-all"
              >
                <span className="truncate">Tiếp tục Mua sắm</span>
              </Link>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="text-center py-8 border-t border-gray-200 mt-12">
          <p className="text-sm text-gray-500">
            Cần hỗ trợ? Liên hệ chúng tôi qua hotline{" "}
            <a className="font-semibold text-primary" href="tel:19001234">
              1900 1234
            </a>{" "}
            hoặc email{" "}
            <a
              className="font-semibold text-primary"
              href="mailto:support@drinkify.com"
            >
              support@drinkify.com
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
