import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi, assetUrl } from "../../services/api";
import Toast from "../../components/Toast";
import createLogger from "../../utils/logger";

const logger = createLogger('AdminCustomers');

const AdminCustomers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // State
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(""); // all, active, blocked
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);

  // Load customers
  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit: 20,
        q: searchQuery,
        role: "User", // Only fetch customers
      };

      const response = await adminApi.getAllUsers(params);
      
      let data = response.data || [];
      
      // Client-side status filtering
      if (statusFilter === "active") {
        data = data.filter(c => c.status === "active");
      } else if (statusFilter === "blocked") {
        data = data.filter(c => c.status === "locked" || c.status === "inactive");
      }

      setCustomers(data);
      setTotalPages(response.pagination?.pages || 1);
      setTotalCustomers(response.pagination?.total || data.length);
      
      logger.info('Customers loaded:', data.length);
    } catch (err) {
      logger.error('Failed to load customers:', err);
      setError("Không thể tải danh sách khách hàng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [currentPage, searchQuery, statusFilter]);

  // Reload when navigating back from edit page with refresh flag
  useEffect(() => {
    if (location.state?.refresh) {
      logger.info('Refresh flag detected, reloading customers');
      loadCustomers();
      // Clear the state to prevent repeated reloads
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  const handleEdit = (customerId) => {
    // Navigate to customer edit page
    logger.info("Edit customer:", customerId);
    navigate(`/admin/customers/edit/${customerId}`);
  };

  const handleToggleLock = async (customerId, currentStatus) => {
    try {
      const newStatus = currentStatus === "active" ? "locked" : "active";
      await adminApi.updateUserStatus(customerId, newStatus);
      setToast({
        type: "success",
        message: newStatus === "active" ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản",
      });
      loadCustomers();
    } catch (err) {
      logger.error('Failed to toggle customer status:', err);
      setToast({
        type: "error",
        message: "Không thể thay đổi trạng thái tài khoản",
      });
    }
  };

  const handleDelete = async (customerId) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa tài khoản khách hàng này?")) {
      return;
    }

    try {
      await adminApi.deleteUser(customerId);
      setToast({
        type: "success",
        message: "Đã xóa tài khoản khách hàng",
      });
      loadCustomers();
    } catch (err) {
      logger.error('Failed to delete customer:', err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Không thể xóa tài khoản",
      });
    }
  };

  const handleAddNew = () => {
    navigate("/admin/customers/create");
  };

  const getStatusBadge = (status) => {
  if (status === "active") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
        Hoạt động
      </span>
    );
  } else {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
        Bị khóa
      </span>
    );
  }
};

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />

      <div className="flex flex-1 flex-col">
        <AdminHeader />

        {/* Toast */}
        {toast && (
          <Toast
            type={toast.type}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        )}

        {/* Main Content */}
        <main className="flex-grow p-4 md:p-6 space-y-6">
          {/* Page Title and Add Button */}
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[#0e1b13]">
              Quản Lý Khách Hàng
            </h2>
            <button
              onClick={handleAddNew}
              className="flex items-center gap-2 min-w-[84px] max-w-[480px] cursor-pointer justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors"
            >
              <span className="material-symbols-outlined">add_circle</span>
              <span className="truncate">Thêm khách hàng</span>
            </button>
          </div>

          {/* Filters and Search */}
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search Bar */}
            <div className="flex-1">
              <label className="flex flex-col min-w-40 !h-10 max-w-sm">
                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                  <div className="text-[#4e976b] flex border-none bg-primary/20 items-center justify-center pl-3 pr-2 rounded-l-lg border-r-0">
                    <span className="material-symbols-outlined">search</span>
                  </div>
                  <input
                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border-none bg-primary/20 h-full placeholder:text-[#4e976b] px-4 rounded-l-none border-l-0 pl-0 text-sm font-normal leading-normal"
                    placeholder="Tìm kiếm theo tên, email, SĐT..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </label>
            </div>

            {/* Status Filter */}
            <div className="min-w-40">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="flex w-full items-center justify-center rounded-lg h-10 px-4 bg-primary/20 text-[#0e1b13] text-sm font-normal leading-normal focus:outline-0 focus:ring-2 focus:ring-primary/50"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Hoạt động</option>
                <option value="blocked">Bị khóa</option>
              </select>
            </div>
          </div>

          {/* Customers Table */}
          <div className="rounded-xl border border-primary/20 bg-background-light shadow-sm">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2 text-gray-600">Đang tải...</span>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center p-8">
                <span className="text-red-600 mb-4">{error}</span>
                <button
                  onClick={loadCustomers}
                  className="px-4 py-2 bg-primary text-[#0e1b13] rounded-lg hover:bg-primary/90 font-medium"
                >
                  Thử lại
                </button>
              </div>
            ) : customers.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-gray-500">
                <span className="material-symbols-outlined text-6xl mb-2">group</span>
                <p>Không tìm thấy khách hàng nào</p>
              </div>
            ) : (
              <>
                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-primary/10">
                      <tr className="text-left text-[#0e1b13]">
                        <th className="p-4 font-medium">Khách hàng</th>
                        <th className="p-4 font-medium">Email</th>
                        <th className="p-4 font-medium">Số điện thoại</th>
                        <th className="p-4 font-medium">Ngày đăng ký</th>
                        <th className="p-4 font-medium">Trạng thái</th>
                        <th className="p-4 font-medium text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary/20">
                      {customers.map((customer) => (
                        <tr
                          key={customer._id}
                          className="hover:bg-primary/5 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <img
                                alt="Avatar"
                                className="h-8 w-8 rounded-full object-cover"
                                src={assetUrl(customer.avatar) || "/default-avatar.png"}
                                onError={(e) => {
                                  e.target.src = "/default-avatar.png";
                                }}
                              />
                              <span className="font-medium text-[#0e1b13]">
                                {customer.name}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">{customer.email}</td>
                          <td className="p-4">{customer.phone || "-"}</td>
                          <td className="p-4">{formatDate(customer.createdAt)}</td>
                          <td className="p-4">
                            {getStatusBadge(customer.status)}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEdit(customer._id)}
                                className="p-1.5 rounded-md hover:bg-primary/20 transition-colors"
                                title="Chỉnh sửa"
                              >
                                <span className="material-symbols-outlined !text-xl">
                                  edit
                                </span>
                              </button>
                              <button
                                onClick={() => handleToggleLock(customer._id, customer.status)}
                                className="p-1.5 rounded-md hover:bg-primary/20 transition-colors"
                                title={customer.status === "active" ? "Khóa tài khoản" : "Mở khóa"}
                              >
                                <span className="material-symbols-outlined !text-xl">
                                  {customer.status === "active" ? "lock" : "lock_open"}
                                </span>
                              </button>
                              <button
                                onClick={() => handleDelete(customer._id)}
                                className="p-1.5 rounded-md hover:bg-red-100 text-red-600 transition-colors"
                                title="Xóa"
                              >
                                <span className="material-symbols-outlined !text-xl">
                                  delete
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between p-4 border-t border-primary/20">
                  <span className="text-sm text-gray-500">
                    Hiển thị {customers.length} trên {totalCustomers} khách hàng
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-2 rounded-md hover:bg-primary/20 disabled:opacity-50 transition-colors"
                      disabled={currentPage === 1}
                    >
                      <span className="material-symbols-outlined !text-xl">
                        chevron_left
                      </span>
                    </button>
                    <span className="text-sm text-gray-600 px-3">
                      Trang {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-2 rounded-md hover:bg-primary/20 disabled:opacity-50 transition-colors"
                      disabled={currentPage === totalPages}
                    >
                      <span className="material-symbols-outlined !text-xl">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminCustomers;
