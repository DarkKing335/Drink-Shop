import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { orderApi } from "../services/api";
import createLogger from "../utils/logger";

const logger = createLogger("OrderDetailPage");

const OrderDetailPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        const response = await orderApi.getOrderById(orderId);

        if (response.success && response.data) {
          setOrder(response.data);
          logger.info("Order details fetched:", response.data);
        } else {
          throw new Error("Failed to fetch order details");
        }
      } catch (err) {
        logger.error("Error fetching order details:", err);
        setError(err.message || "Không thể tải thông tin đơn hàng");
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  const getStatusText = (status) => {
    const statusMap = {
      pending: "Chờ xử lý",
      confirmed: "Đã xác nhận",
      processing: "Đang xử lý",
      shipping: "Đang giao",
      completed: "Hoàn thành",
      cancelled: "Đã hủy",
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status) => {
    const colorMap = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
      confirmed: "bg-blue-100 text-blue-800 border-blue-300",
      processing: "bg-orange-100 text-orange-800 border-orange-300",
      shipping: "bg-purple-100 text-purple-800 border-purple-300",
      completed: "bg-green-100 text-green-800 border-green-300",
      cancelled: "bg-red-100 text-red-800 border-red-300",
    };
    return colorMap[status] || "bg-gray-100 text-gray-800 border-gray-300";
  };

  if (loading) {
    return (
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-8 max-w-5xl">
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-8 max-w-5xl">
          <div className="text-center py-20">
            <div className="flex items-center justify-center size-16 rounded-full bg-red-100 text-red-600 mx-auto mb-4">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "32px" }}
              >
                error
              </span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Không tìm thấy đơn hàng
            </h2>
            <p className="text-slate-600 mb-6">
              {error || "Đơn hàng không tồn tại hoặc đã bị xóa."}
            </p>
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-slate-900 rounded-lg font-bold hover:bg-opacity-90 transition-colors"
            >
              <span className="material-symbols-outlined">arrow_back</span>
              Quay lại lịch sử đơn hàng
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-grow bg-background-light">
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-20 xl:px-40 py-8 max-w-5xl">
        {/* Back Button */}
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-medium mb-6 transition-colors"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Quay lại lịch sử đơn hàng
        </Link>

        {/* Header */}
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 mb-2">
              Chi tiết đơn hàng
            </h1>
            <p className="text-slate-600">
              Mã đơn hàng:{" "}
              <span className="font-semibold text-slate-900">
                #{order.orderId}
              </span>
            </p>
          </div>
          <div
            className={`inline-flex items-center justify-center rounded-full py-2 px-4 text-sm font-bold border ${getStatusColor(
              order.status
            )}`}
          >
            {getStatusText(order.status)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Order Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-xl border border-primary/20 p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                Sản phẩm đã đặt
              </h2>
              <div className="space-y-4">
                {order.items &&
                  order.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-4 pb-4 border-b border-primary/10 last:border-0 last:pb-0"
                    >
                      <div className="flex-shrink-0 w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center overflow-hidden">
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
                          className="material-symbols-outlined text-primary text-2xl"
                          style={{ display: item.image ? "none" : "block" }}
                        >
                          local_cafe
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900">
                          {item.name}
                        </h3>
                        <div className="text-sm text-slate-600 mt-1 space-y-0.5">
                          {item.size && <p>Size: {item.size}</p>}
                          {item.sugar !== undefined && (
                            <p>Đường: {item.sugar}%</p>
                          )}
                          {item.ice !== undefined && <p>Đá: {item.ice}%</p>}
                          {item.toppings && item.toppings.length > 0 && (
                            <p>Topping: {item.toppings.join(", ")}</p>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          Số lượng: {item.quantity}
                        </p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="font-semibold text-slate-900">
                          {(item.price * item.quantity).toLocaleString("vi-VN")}
                          đ
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.price.toLocaleString("vi-VN")}đ/món
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Order Timeline */}
            <div className="bg-white rounded-xl border border-primary/20 p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                Lịch sử đơn hàng
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-base">
                      check
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">
                      Đơn hàng đã được đặt
                    </p>
                    <p className="text-sm text-slate-600">
                      {new Date(order.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                </div>
                {order.updatedAt && order.updatedAt !== order.createdAt && (
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-base">
                        update
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">
                        Cập nhật trạng thái
                      </p>
                      <p className="text-sm text-slate-600">
                        {new Date(order.updatedAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-xl border border-primary/20 p-6 sticky top-24">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                Tóm tắt đơn hàng
              </h2>

              <div className="space-y-3 mb-4 pb-4 border-b border-primary/10">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Tạm tính</span>
                  <span className="font-semibold text-slate-900">
                    {order.subtotal?.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Phí vận chuyển</span>
                  <span className="font-semibold text-slate-900">
                    {order.shippingFee?.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Giảm giá</span>
                    <span className="font-semibold text-green-600">
                      -{order.discount?.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-baseline mb-6">
                <span className="text-lg font-bold text-slate-900">
                  Tổng cộng
                </span>
                <span className="text-2xl font-extrabold text-primary">
                  {order.total?.toLocaleString("vi-VN")}đ
                </span>
              </div>

              {/* Shipping Address */}
              <div className="pt-4 border-t border-primary/10">
                <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-xl">
                    location_on
                  </span>
                  Địa chỉ giao hàng
                </h3>
                <div className="text-sm text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-900">
                    {order.shippingAddress?.fullName}
                  </p>
                  <p>{order.phone}</p>
                  <p>{order.shippingAddress?.street}</p>
                  <p>
                    {order.shippingAddress?.ward},{" "}
                    {order.shippingAddress?.district},{" "}
                    {order.shippingAddress?.city}
                  </p>
                </div>
              </div>

              {/* Payment Method */}
              <div className="pt-4 border-t border-primary/10 mt-4">
                <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-xl">
                    payment
                  </span>
                  Phương thức thanh toán
                </h3>
                <p className="text-sm text-slate-600">
                  {order.paymentMethod === "cod"
                    ? "Thanh toán khi nhận hàng (COD)"
                    : order.paymentMethod === "credit_card"
                    ? "Thẻ tín dụng/Ghi nợ"
                    : "Ví điện tử"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Trạng thái:{" "}
                  {order.paymentStatus === "pending"
                    ? "Chưa thanh toán"
                    : "Đã thanh toán"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default OrderDetailPage;
