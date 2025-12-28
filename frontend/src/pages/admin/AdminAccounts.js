import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi } from "../../services/api";
import { assetUrl } from "../../services/api";
import Toast from "../../components/Toast";

const AdminAccounts = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [selectedRole, setSelectedRole] = useState("all-staff"); // Default: show all staff roles
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // Load admin accounts
  const loadAdminAccounts = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit: 20,
        q: searchQuery,
      };
      
      // Backend filter: Only fetch Admin/Manager/Staff roles
      if (selectedRole && selectedRole !== 'all-staff') {
        // Specific role selected
        params.role = selectedRole;
      } else {
        // "all-staff" means all non-User roles
        // We'll handle this by filtering multiple roles
        // Since backend doesn't support $in via query string, we send a special flag
        params.excludeRole = 'User';
      }

      const response = await adminApi.getAllUsers(params);
      
      setAdminAccounts(response.data);
      setTotalPages(response.pagination.pages);
      setTotalUsers(response.pagination.total);
    } catch (err) {
      setError("Không thể tải danh sách tài khoản");
      console.error("Error loading admin accounts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminAccounts();
  }, [currentPage, searchQuery, selectedRole]);

  // Reload when navigating back from edit page with refresh flag
  useEffect(() => {
    if (location.state?.refresh) {
      console.log('Refresh flag detected, reloading admin accounts');
      loadAdminAccounts();
      // Clear the state to prevent repeated reloads
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  const handleEdit = (userId) => {
    // Navigate to edit page
    navigate(`/admin/accounts/edit/${userId}`);
  };



  const handleDelete = async (userId) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa tài khoản này?")) {
      return;
    }

    try {
      await adminApi.deleteUser(userId);
      setToast({ type: "success", message: "Xóa tài khoản thành công" });
      loadAdminAccounts(); // Reload list
    } catch (err) {
      setToast({ type: "error", message: "Không thể xóa tài khoản" });
      console.error("Error deleting user:", err);
    }
  };

  const handleStatusChange = async (userId, currentStatus) => {
    try {
      const newStatus = currentStatus === "active" ? "inactive" : "active";
      await adminApi.updateUserStatus(userId, newStatus);
      setToast({
        type: "success",
        message: `Tài khoản đã được ${newStatus === "active" ? "kích hoạt" : "vô hiệu hóa"}`,
      });
      loadAdminAccounts(); // Reload list
    } catch (err) {
      setToast({
        type: "error",
        message: "Không thể thay đổi trạng thái tài khoản",
      });
      console.error("Error updating user status:", err);
    }
  };

  const handleLockToggle = async (userId, currentStatus) => {
    try {
      const newStatus = currentStatus === "locked" ? "active" : "locked";
      const action = newStatus === "locked" ? "khóa" : "mở khóa";
      
      if (!window.confirm(`Bạn có chắc chắn muốn ${action} tài khoản này?`)) {
        return;
      }

      await adminApi.updateUserStatus(userId, newStatus);
      setToast({
        type: "success",
        message: `Tài khoản đã được ${action} thành công`,
      });
      loadAdminAccounts(); // Reload list
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Không thể thay đổi trạng thái tài khoản",
      });
      console.error("Error toggling lock status:", err);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminApi.updateUserRole(userId, newRole);
      setToast({ type: "success", message: "Cập nhật vai trò thành công" });
      loadAdminAccounts(); // Reload list
    } catch (err) {
      setToast({ type: "error", message: "Không thể cập nhật vai trò" });
      console.error("Error updating user role:", err);
    }
  };

  const handleAddNew = () => {
    navigate("/admin/accounts/create");
  };

  const getRoleBadge = (role) => {
    const roleConfig = {
      Admin: { color: "blue", label: "Admin" },
      Manager: { color: "purple", label: "Quản lý" },
      Staff: { color: "yellow", label: "Nhân viên" },
      User: { color: "gray", label: "Khách hàng" },
    };

    const config = roleConfig[role] || { color: "gray", label: role };
    const colorClasses = {
      blue: "bg-blue-100 text-blue-800",
      purple: "bg-purple-100 text-purple-800",
      yellow: "bg-yellow-100 text-yellow-800",
      gray: "bg-gray-100 text-gray-800",
    };

    return (
      <span
        className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
          colorClasses[config.color]
        }`}
      >
        {config.label}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    if (status === "active") {
      return (
        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
          Hoạt động
        </span>
      );
    } else if (status === "locked") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
          <span className="material-symbols-outlined !text-sm">lock</span>
          Khóa
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
          Vô hiệu hóa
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

        {/* Toast notifications */}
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
              Quản lý tài khoản Admin
            </h2>
            <button
              onClick={handleAddNew}
              className="flex items-center gap-2 min-w-[84px] max-w-[480px] cursor-pointer justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors"
            >
              <span className="material-symbols-outlined">add_circle</span>
              <span className="truncate">Thêm tài khoản</span>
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
                    placeholder="Tìm kiếm theo tên hoặc email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </label>
            </div>

            {/* Role Filter */}
            <div className="min-w-40">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="flex w-full items-center justify-center rounded-lg h-10 px-4 bg-primary/20 text-[#0e1b13] text-sm font-normal leading-normal focus:outline-0 focus:ring-2 focus:ring-primary/50"
              >
                <option value="all-staff">Tất cả vai trò</option>
                <option value="Admin">Admin</option>
                <option value="Manager">Quản lý</option>
                <option value="Staff">Nhân viên</option>
              </select>
            </div>
          </div>

          {/* Admin Accounts Table */}
          <div className="rounded-xl border border-primary/20 bg-background-light shadow-sm">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2 text-gray-600">Đang tải...</span>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center p-8">
                <span className="text-red-600">{error}</span>
              </div>
            ) : (
              <>
                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-primary/10">
                      <tr className="text-left text-[#0e1b13]">
                        <th className="p-4 font-medium">Tài khoản</th>
                        <th className="p-4 font-medium">Email</th>
                        <th className="p-4 font-medium">Vai trò</th>
                        <th className="p-4 font-medium">Ngày tham gia</th>
                        <th className="p-4 font-medium">Trạng thái</th>
                        <th className="p-4 font-medium text-right">
                          Hành động
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary/20">
                      {adminAccounts.map((user) => (
                        <tr
                          key={user._id}
                          className="hover:bg-primary/5 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <img
                                alt="Avatar"
                                className="h-8 w-8 rounded-full object-cover"
                                src={
                                  assetUrl(user.avatar) || "/default-avatar.png"
                                }
                                onError={(e) => {
                                  e.target.src = "/default-avatar.png";
                                }}
                              />
                              <span className="font-medium text-[#0e1b13]">
                                {user.name}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">{user.email}</td>
                          <td className="p-4">
                            <select
                              value={user.role}
                              onChange={(e) =>
                                handleRoleChange(user._id, e.target.value)
                              }
                              className="text-xs px-2 py-1 rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-primary"
                              disabled={user.role === "Admin"} // Prevent changing Admin role
                            >
                              <option value="User">Khách hàng</option>
                              <option value="Staff">Nhân viên</option>
                              <option value="Manager">Quản lý</option>
                              <option value="Admin">Admin</option>
                            </select>
                          </td>
                          <td className="p-4">{formatDate(user.createdAt)}</td>
                          <td className="p-4">
                            {getStatusBadge(user.status)}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEdit(user._id)}
                                className="p-1.5 rounded-md hover:bg-primary/20 transition-colors"
                                title="Chỉnh sửa"
                              >
                                <span className="material-symbols-outlined !text-xl">
                                  edit
                                </span>
                              </button>
                              {user.role !== "Admin" && (
                                <>
                                  <button
                                    onClick={() => handleLockToggle(user._id, user.status)}
                                    className={`p-1.5 rounded-md transition-colors ${
                                      user.status === "locked"
                                        ? "hover:bg-green-100 hover:text-green-600"
                                        : "hover:bg-orange-100 hover:text-orange-600"
                                    }`}
                                    title={user.status === "locked" ? "Mở khóa" : "Khóa tài khoản"}
                                  >
                                    <span className="material-symbols-outlined !text-xl">
                                      {user.status === "locked" ? "lock_open" : "lock"}
                                    </span>
                                  </button>
                                  <button
                                    onClick={() => handleDelete(user._id)}
                                    className="p-1.5 rounded-md hover:bg-red-100 hover:text-red-600 transition-colors"
                                    title="Xóa"
                                  >
                                    <span className="material-symbols-outlined !text-xl">
                                      delete
                                    </span>
                                  </button>
                                </>
                              )}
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
                    Hiển thị {adminAccounts.length} trên {totalUsers} tài khoản
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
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
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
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

export default AdminAccounts;
