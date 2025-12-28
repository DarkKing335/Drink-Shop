import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminCreateAccount = () => {
  const navigate = useNavigate();
  const contentRef = useFadeIn(0.6);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "Staff",
    permissions: {
      products: true,
      orders: true,
      customers: false,
      reports: true,
      marketing: false,
    },
  });

  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePermissionChange = (permission) => {
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permission]: !prev.permissions[permission],
      },
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setToast({ type: "error", message: "Vui lòng chọn file ảnh hợp lệ" });
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setToast({
          type: "error",
          message: "Kích thước ảnh không được vượt quá 5MB",
        });
        return;
      }

      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      setToast({ type: "error", message: "Vui lòng nhập họ tên" });
      return;
    }

    if (!formData.email.trim()) {
      setToast({ type: "error", message: "Vui lòng nhập địa chỉ email" });
      return;
    }

    // Basic email validation
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(formData.email)) {
      setToast({ type: "error", message: "Vui lòng nhập email hợp lệ" });
      return;
    }

    if (!formData.password) {
      setToast({ type: "error", message: "Vui lòng nhập mật khẩu" });
      return;
    }

    if (formData.password.length < 8) {
      setToast({ type: "error", message: "Mật khẩu phải có ít nhất 8 ký tự" });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setToast({ type: "error", message: "Mật khẩu xác nhận không khớp" });
      return;
    }

    if (!formData.role) {
      setToast({ type: "error", message: "Vui lòng chọn vai trò" });
      return;
    }

    try {
      setLoading(true);

      // Prepare form data for multipart upload
      const submitData = new FormData();

      // Add basic fields
      submitData.append("name", formData.name);
      submitData.append("email", formData.email);
      submitData.append("phone", formData.phone || "");
      submitData.append("password", formData.password);
      submitData.append("role", formData.role);
      submitData.append("permissions", JSON.stringify(formData.permissions));

      // Add avatar if selected
      if (avatar) {
        submitData.append("avatar", avatar);
      }

      const response = await adminApi.createAdminAccount(submitData);

      if (response.success) {
        setToast({
          type: "success",
          message: "Tạo tài khoản quản trị viên thành công!",
        });
        setTimeout(() => {
          navigate("/admin/accounts");
        }, 2000);
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể tạo tài khoản quản trị viên",
        });
      }
    } catch (error) {
      console.error("Error creating admin account:", error);
      setToast({
        type: "error",
        message: "Lỗi khi tạo tài khoản quản trị viên",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />
      <div className="flex flex-1 flex-col">
        <AdminHeader />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10">
          <div ref={contentRef} className="mx-auto max-w-7xl">
            {/* Breadcrumbs */}
            <div className="flex flex-wrap gap-2 mb-4">
              <Link
                to="/admin/accounts"
                className="text-primary/80 dark:text-primary/90 text-sm font-medium leading-normal hover:underline"
              >
                Quản lý Tài Khoản
              </Link>
              <span className="text-gray-500 dark:text-gray-400 text-sm font-medium leading-normal">
                /
              </span>
              <span className="text-gray-800 dark:text-gray-200 text-sm font-medium leading-normal">
                Thêm Mới
              </span>
            </div>

            {/* Page Heading */}
            <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
              <h1 className="text-gray-900 dark:text-white text-3xl font-bold leading-tight tracking-tight min-w-72">
                Thêm Tài Khoản Quản Trị Viên
              </h1>
            </div>

            {/* Form Container */}
            <form
              onSubmit={handleSubmit}
              className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-8">
                {/* Left Column: Personal Info */}
                <div className="flex flex-col gap-6">
                  <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em]">
                    Thông Tin Cá Nhân & Đăng Nhập
                  </h3>

                  {/* Avatar Upload */}
                  <div className="flex flex-col">
                    <div className="flex flex-col items-center gap-6 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 px-6 py-10">
                      {avatarPreview ? (
                        <div className="flex flex-col items-center gap-4">
                          <div
                            className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-20"
                            style={{
                              backgroundImage: `url("${avatarPreview}")`,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setAvatar(null);
                              setAvatarPreview(null);
                            }}
                            className="text-sm text-red-500 hover:text-red-700"
                          >
                            Xóa ảnh
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex max-w-[480px] flex-col items-center gap-2">
                            <p className="text-gray-900 dark:text-white text-base font-bold leading-tight">
                              Tải ảnh đại diện
                            </p>
                            <p className="text-gray-600 dark:text-gray-300 text-sm font-normal leading-normal max-w-[480px] text-center">
                              PNG, JPG lên đến 5MB
                            </p>
                          </div>
                          <label className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary/20 text-gray-900 dark:text-white text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary/30">
                            <span className="truncate">Tải lên</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarChange}
                              className="hidden"
                            />
                          </label>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="flex flex-col gap-4">
                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        htmlFor="name"
                      >
                        Họ tên
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="Nhập họ tên đầy đủ"
                        className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        htmlFor="email"
                      >
                        Email
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="Nhập địa chỉ email"
                        className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        htmlFor="phone"
                      >
                        Số điện thoại
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="Nhập số điện thoại"
                        className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2"
                      />
                    </div>

                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        htmlFor="password"
                      >
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          required
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="Tạo mật khẩu (tối thiểu 8 ký tự)"
                          className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          <span className="material-symbols-outlined text-xl">
                            {showPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                        htmlFor="confirmPassword"
                      >
                        Xác nhận mật khẩu
                      </label>
                      <div className="relative">
                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          required
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="Xác nhận lại mật khẩu"
                          className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          <span className="material-symbols-outlined text-xl">
                            {showConfirmPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Permissions */}
                <div className="flex flex-col gap-6">
                  <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight tracking-[-0.015em]">
                    Phân Quyền & Cài Đặt
                  </h3>

                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      htmlFor="role"
                    >
                      Vai trò
                    </label>
                    <select
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary focus:border-primary px-3 py-2"
                    >
                      <option value="Staff">Nhân viên</option>
                      <option value="Manager">Quản lý</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <h4 className="text-base font-semibold text-gray-800 dark:text-gray-200 mb-4">
                      Quyền Hạn Chi Tiết
                    </h4>
                    <div className="space-y-4">
                      {/* Permission Toggle Item */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-sm text-gray-700 dark:text-gray-300"
                          htmlFor="perm-products"
                        >
                          Quản lý sản phẩm
                        </label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            checked={formData.permissions.products}
                            onChange={() => handlePermissionChange("products")}
                            className="sr-only peer"
                            id="perm-products"
                            type="checkbox"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>

                      {/* Permission Toggle Item */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-sm text-gray-700 dark:text-gray-300"
                          htmlFor="perm-orders"
                        >
                          Quản lý đơn hàng
                        </label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            checked={formData.permissions.orders}
                            onChange={() => handlePermissionChange("orders")}
                            className="sr-only peer"
                            id="perm-orders"
                            type="checkbox"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>

                      {/* Permission Toggle Item */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-sm text-gray-700 dark:text-gray-300"
                          htmlFor="perm-customers"
                        >
                          Quản lý khách hàng
                        </label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            checked={formData.permissions.customers}
                            onChange={() => handlePermissionChange("customers")}
                            className="sr-only peer"
                            id="perm-customers"
                            type="checkbox"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>

                      {/* Permission Toggle Item */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-sm text-gray-700 dark:text-gray-300"
                          htmlFor="perm-reports"
                        >
                          Xem báo cáo & thống kê
                        </label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            checked={formData.permissions.reports}
                            onChange={() => handlePermissionChange("reports")}
                            className="sr-only peer"
                            id="perm-reports"
                            type="checkbox"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>

                      {/* Permission Toggle Item */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-sm text-gray-700 dark:text-gray-300"
                          htmlFor="perm-marketing"
                        >
                          Quản lý khuyến mãi
                        </label>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            checked={formData.permissions.marketing}
                            onChange={() => handlePermissionChange("marketing")}
                            className="sr-only peer"
                            id="perm-marketing"
                            type="checkbox"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/50 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 mt-10 pt-6 border-t border-gray-200 dark:border-gray-700">
                <Link
                  to="/admin/accounts"
                  className="flex min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-sm font-bold leading-normal tracking-[0.015em] hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  <span className="truncate">Hủy</span>
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-gray-900 text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">
                    {loading ? "Đang tạo..." : "Tạo Tài Khoản"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>

      {/* Toast Notifications */}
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

export default AdminCreateAccount;
