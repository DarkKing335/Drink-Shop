import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminOrders = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const contentRef = useFadeIn(0.6);

  // Load orders from API
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit: 20,
        q: searchTerm,
        status: activeFilter !== "all" ? activeFilter : undefined,
      };

      const response = await adminApi.getAllOrders(params);
      setOrders(response.data || []);
      setTotalPages(response.pagination?.pages || 1);
      setTotalOrders(response.pagination?.total || 0);
    } catch (err) {
      setError("Không thể tải danh sách đơn hàng");
      console.error("Error loading orders:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, activeFilter]);

  useEffect(() => {
    loadOrders();
  }, [currentPage, searchTerm, activeFilter, loadOrders]);

  const handleStatusChange = async (orderId, newStatus, currentStatus) => {
    // Check if confirmation is needed for critical status changes
    const criticalStatuses = ['completed', 'cancelled'];
    
    if (criticalStatuses.includes(newStatus) && newStatus !== currentStatus) {
      // Show confirmation dialog
      setPendingStatusChange({ orderId, newStatus, currentStatus });
      setShowConfirmDialog(true);
      return;
    }

    // No confirmation needed, proceed directly
    await executeStatusChange(orderId, newStatus);
  };

  const executeStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingOrderId(orderId);
      await adminApi.updateOrderStatus(orderId, newStatus);
      
      setToast({
        type: "success",
        message: "Cập nhật trạng thái đơn hàng thành công",
      });
      
      loadOrders(); // Reload list
      
      // Trigger event to refresh notifications in AdminHeader
      window.dispatchEvent(new CustomEvent('orderStatusUpdated'));
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Không thể cập nhật trạng thái đơn hàng",
      });
      console.error("Error updating order status:", err);
    } finally {
      setUpdatingOrderId(null);
      setShowConfirmDialog(false);
      setPendingStatusChange(null);
    }
  };

  const confirmStatusChange = () => {
    if (pendingStatusChange) {
      executeStatusChange(pendingStatusChange.orderId, pendingStatusChange.newStatus);
    }
  };

  const cancelStatusChange = () => {
    setShowConfirmDialog(false);
    setPendingStatusChange(null);
  };

  const getStatusLabel = (status) => {
    const statusMap = {
      pending: 'Chờ xử lý',
      confirmed: 'Đã xác nhận',
      processing: 'Đang xử lý',
      shipping: 'Đang giao',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    return statusMap[status] || status;
  };

  const filters = [
    { id: "all", label: "Tất cả" },
    { id: "pending", label: "Chờ xử lý" },
    { id: "confirmed", label: "Đã xác nhận" },
    { id: "processing", label: "Đang xử lý" },
    { id: "shipping", label: "Đang giao" },
    { id: "completed", label: "Hoàn thành" },
    { id: "cancelled", label: "Đã hủy" },
  ];

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedOrders(orders.map((order) => order._id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOrder = (orderId) => {
    if (selectedOrders.includes(orderId)) {
      setSelectedOrders(selectedOrders.filter((id) => id !== orderId));
    } else {
      setSelectedOrders([...selectedOrders, orderId]);
    }
  };

  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />

      <div className="flex flex-1 flex-col">
        <AdminHeader />

        <main className="flex-1 p-8 bg-background-light">
          <div ref={contentRef} className="max-w-7xl mx-auto">
            {/* Page Heading */}
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
              <h1 className="text-4xl font-black tracking-tighter text-gray-900">
                Quản Lý Đơn Hàng
              </h1>
              <Link to="/admin/orders/create">
                <button className="flex items-center justify-center gap-2 overflow-hidden rounded-lg h-10 px-4 bg-primary text-black text-sm font-bold leading-normal tracking-wide hover:opacity-90 transition-opacity">
                  <span className="material-symbols-outlined">add</span>
                  <span className="truncate">Tạo Đơn Hàng Mới</span>
                </button>
              </Link>
            </div>

            {/* Search and Filters */}
            <div className="mb-4 space-y-4">
              <div className="relative w-full">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  search
                </span>
                <input
                  type="text"
                  className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-gray-200 bg-white h-12 placeholder:text-gray-400 pl-12 pr-4 text-base font-normal"
                  placeholder="Tìm kiếm theo mã ĐH, tên KH..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-full px-4 ${
                      activeFilter === filter.id
                        ? "bg-primary/20"
                        : "bg-white hover:bg-primary/20"
                    }`}
                  >
                    <p
                      className={`text-sm font-medium ${
                        activeFilter === filter.id
                          ? "text-gray-900"
                          : "text-gray-600"
                      }`}
                    >
                      {filter.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    <span className="text-gray-600">Đang tải đơn hàng...</span>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-4xl text-red-500 mb-2">
                      error
                    </span>
                    <p className="text-red-600 font-medium">{error}</p>
                    <button
                      onClick={loadOrders}
                      className="mt-3 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      Thử lại
                    </button>
                  </div>
                </div>
              ) : orders.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-4xl text-gray-400 mb-2">
                      shopping_bag
                    </span>
                    <p className="text-gray-600">Không có đơn hàng nào</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="p-4 text-center w-12">
                          <input
                            type="checkbox"
                            className="h-5 w-5 rounded border-gray-300 bg-transparent text-primary checked:bg-primary checked:border-primary focus:ring-1 focus:ring-offset-0 focus:ring-primary/50"
                            checked={selectedOrders.length === orders.length && orders.length > 0}
                            onChange={handleSelectAll}
                          />
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Mã ĐH
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Khách Hàng
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Ngày Đặt
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Tổng Tiền
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Trạng Thái & Cập Nhật
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 uppercase tracking-wider">
                          Thao Tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {orders.map((order) => {
                        const getStatusInfo = (status) => {
                          switch (status) {
                            case "pending":
                              return {
                                label: "Chờ xử lý",
                                color: "bg-yellow-100 text-yellow-800",
                              };
                            case "confirmed":
                              return {
                                label: "Đã xác nhận",
                                color: "bg-blue-100 text-blue-800",
                              };
                            case "processing":
                              return {
                                label: "Đang xử lý",
                                color: "bg-orange-100 text-orange-800",
                              };
                            case "shipping":
                              return {
                                label: "Đang giao",
                                color: "bg-purple-100 text-purple-800",
                              };
                            case "completed":
                              return {
                                label: "Hoàn thành",
                                color: "bg-green-100 text-green-800",
                              };
                            case "cancelled":
                              return {
                                label: "Đã hủy",
                                color: "bg-red-100 text-red-800",
                              };
                            default:
                              return {
                                label: status,
                                color: "bg-gray-100 text-gray-800",
                              };
                          }
                        };

                        const statusInfo = getStatusInfo(order.status);
                        const orderDate = new Date(
                          order.createdAt
                        ).toLocaleDateString("vi-VN");
                        const isUpdating = updatingOrderId === order.orderId;

                        return (
                          <tr key={order._id} className={isUpdating ? "opacity-50" : ""}>
                            <td className="p-4 text-center">
                              <input
                                type="checkbox"
                                className="h-5 w-5 rounded border-gray-300 bg-transparent text-primary checked:bg-primary checked:border-primary focus:ring-1 focus:ring-offset-0 focus:ring-primary/50"
                                checked={selectedOrders.includes(order._id)}
                                onChange={() => handleSelectOrder(order._id)}
                                disabled={isUpdating}
                              />
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {order.orderId}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                              {order.email}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                              {orderDate}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                              {order.total?.toLocaleString("vi-VN")}đ
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}
                                >
                                  {statusInfo.label}
                                </span>
                                {isUpdating ? (
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <span className="animate-spin material-symbols-outlined text-sm">progress_activity</span>
                                    Đang cập nhật...
                                  </div>
                                ) : (
                                  <select
                                    value={order.status}
                                    onChange={(e) =>
                                      handleStatusChange(
                                        order.orderId,
                                        e.target.value,
                                        order.status
                                      )
                                    }
                                    disabled={isUpdating}
                                    className="text-xs border border-gray-300 rounded px-2 py-1 bg-white hover:border-primary focus:ring-1 focus:ring-primary transition-colors"
                                  >
                                    <option value="pending">Chờ xử lý</option>
                                    <option value="confirmed">Đã xác nhận</option>
                                    <option value="processing">Đang xử lý</option>
                                    <option value="shipping">Đang giao</option>
                                    <option value="completed">Hoàn thành</option>
                                    <option value="cancelled">Đã hủy</option>
                                  </select>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <button
                                onClick={() => viewOrderDetails(order)}
                                className="inline-flex items-center gap-1 text-primary hover:text-primary/80 font-medium text-sm transition-colors"
                                disabled={isUpdating}
                              >
                                <span className="material-symbols-outlined text-base">visibility</span>
                                Xem chi tiết
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-600">
                Hiển thị{" "}
                <span className="font-medium">
                  {(currentPage - 1) * 20 + 1}-
                  {Math.min(currentPage * 20, totalOrders)}
                </span>{" "}
                trên <span className="font-medium">{totalOrders}</span> kết quả
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  className="flex items-center justify-center h-9 w-9 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50"
                  disabled={currentPage === 1}
                >
                  <span className="material-symbols-outlined text-lg">
                    chevron_left
                  </span>
                </button>
                <span className="text-sm text-gray-600 px-3">
                  Trang {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  className="flex items-center justify-center h-9 w-9 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50"
                  disabled={currentPage === totalPages}
                >
                  <span className="material-symbols-outlined text-lg">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && pendingStatusChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-shrink-0 w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-yellow-600 text-2xl">warning</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Xác nhận thay đổi trạng thái
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Bạn có chắc chắn muốn thay đổi trạng thái đơn hàng?
                  </p>
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Từ:</span>{" "}
                  <span className="text-gray-900">{getStatusLabel(pendingStatusChange.currentStatus)}</span>
                </p>
                <p className="text-sm text-gray-700 mt-2">
                  <span className="font-medium">Sang:</span>{" "}
                  <span className="font-bold text-primary">{getStatusLabel(pendingStatusChange.newStatus)}</span>
                </p>
              </div>

              {pendingStatusChange.newStatus === 'cancelled' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <p className="text-sm text-red-800">
                    <span className="font-semibold">Lưu ý:</span> Đơn hàng đã hủy không thể khôi phục.
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={cancelStatusChange}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                onClick={confirmStatusChange}
                className="px-4 py-2 bg-primary text-black rounded-lg font-bold hover:opacity-90 transition-opacity"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal - Keep existing modal code */}
      {showDetailsModal && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-2xl font-bold text-gray-900">
                Chi Tiết Đơn Hàng
              </h2>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Mã Đơn Hàng</p>
                  <p className="font-semibold text-gray-900">
                    {selectedOrder.orderId}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Ngày Đặt</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(selectedOrder.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Trạng Thái</p>
                  <p className="font-semibold text-gray-900">
                    {getStatusLabel(selectedOrder.status)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">
                    Phương Thức Thanh Toán
                  </p>
                  <p className="font-semibold text-gray-900">
                    {selectedOrder.paymentMethod === "cod"
                      ? "Tiền mặt"
                      : selectedOrder.paymentMethod === "momo"
                      ? "MoMo"
                      : "Chưa xác định"}
                  </p>
                </div>
              </div>

              {/* Customer Info */}
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Thông Tin Khách Hàng
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Email:</span>
                    <span className="font-medium">{selectedOrder.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Số Điện Thoại:</span>
                    <span className="font-medium">
                      {selectedOrder.phone || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              {selectedOrder.shippingAddress && (
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Địa Chỉ Giao Hàng
                  </h3>
                  <p className="text-gray-700">
                    {selectedOrder.shippingAddress.fullAddress ||
                      `${selectedOrder.shippingAddress.street || ""}, ${
                        selectedOrder.shippingAddress.ward || ""
                      }, ${selectedOrder.shippingAddress.district || ""}, ${
                        selectedOrder.shippingAddress.city || ""
                      }`}
                  </p>
                </div>
              )}

              {/* Order Items */}
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-900 mb-3">Sản Phẩm</h3>
                <div className="space-y-3">
                  {selectedOrder.items &&
                    selectedOrder.items.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-start bg-gray-50 p-3 rounded-lg"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">
                            {item.product?.name || item.name || "Sản phẩm"}
                          </p>
                          <p className="text-sm text-gray-600">
                            Số lượng: {item.quantity}
                          </p>
                          {item.customizations &&
                            Object.keys(item.customizations).length > 0 && (
                              <p className="text-xs text-gray-500 mt-1">
                                {Object.entries(item.customizations)
                                  .map(([key, value]) => `${key}: ${value}`)
                                  .join(", ")}
                              </p>
                            )}
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {item.price?.toLocaleString("vi-VN")}đ
                          </p>
                          <p className="text-sm text-gray-500">
                            × {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Order Summary */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tạm Tính:</span>
                    <span className="font-medium">
                      {(
                        selectedOrder.subtotal || selectedOrder.total
                      )?.toLocaleString("vi-VN")}
                      đ
                    </span>
                  </div>
                  {selectedOrder.shippingFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Phí Vận Chuyển:</span>
                      <span className="font-medium">
                        {selectedOrder.shippingFee?.toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                  )}
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Giảm Giá:</span>
                      <span className="font-medium">
                        -{selectedOrder.discount?.toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Tổng Cộng:</span>
                    <span className="text-primary">
                      {selectedOrder.total?.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default AdminOrders;
