import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi, assetUrl } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminEditAccount = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const contentRef = useFadeIn(0.6);
  const avatarInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "Staff",
    permissions: {
      products: true,
      orders: true,
      customers: false,
      reports: true,
      marketing: false,
    },
  });

  const [currentAvatar, setCurrentAvatar] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Load account data
  useEffect(() => {
    const loadAccount = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getUserById(id);
        
        if (response.success) {
          const account = response.data;
          setFormData({
            name: account.name || "",
            email: account.email || "",
            phone: account.phone || "",
            role: account.role || "Staff",
            permissions: account.permissions || {
              products: true,
              orders: true,
              customers: false,
              reports: true,
              marketing: false,
            },
          });
          // Set current avatar
          if (account.avatar) {
            setCurrentAvatar(assetUrl(account.avatar));
          }
        } else {
          setToast({
            type: "error",
            message: "Không thể tải thông tin tài khoản",
          });
        }
      } catch (error) {
        console.error("Error loading account:", error);
        setToast({
          type: "error",
          message: "Lỗi khi tải thông tin tài khoản",
        });
      } finally {
        setLoading(false);
      }
    };

    loadAccount();
  }, [id]);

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

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarInputRef.current) {
      avatarInputRef.current.value = "";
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

    if (!formData.role) {
      setToast({ type: "error", message: "Vui lòng chọn vai trò" });
      return;
    }

    try {
      setSaving(true);

      // Prepare form data
      let submitData;
      if (avatarFile) {
        // Use FormData if avatar is uploaded
        submitData = new FormData();
        submitData.append("name", formData.name);
        submitData.append("email", formData.email);
        submitData.append("phone", formData.phone || "");
        submitData.append("role", formData.role);
        submitData.append("permissions", JSON.stringify(formData.permissions));
        submitData.append("avatar", avatarFile);
      } else {
        // Use JSON if no avatar
        submitData = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone || "",
          role: formData.role,
          permissions: formData.permissions,
        };
      }

      const response = await adminApi.updateUser(id, submitData);

      if (response.success) {
        // Clear avatar upload states
        setAvatarFile(null);
        setAvatarPreview(null);
        if (avatarInputRef.current) {
          avatarInputRef.current.value = "";
        }

        // Reload account data to get updated avatar
        const updatedAccount = await adminApi.getUserById(id);
        if (updatedAccount.success && updatedAccount.data.avatar) {
          setCurrentAvatar(assetUrl(updatedAccount.data.avatar));
        }

        setToast({
          type: "success",
          message: "Cập nhật tài khoản thành công!",
        });
        
        // Redirect with refresh flag
        setTimeout(() => {
          navigate("/admin/accounts", { state: { refresh: true } });
        }, 1500);
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể cập nhật tài khoản",
        });
      }
    } catch (error) {
      console.error("Error updating account:", error);
      setToast({
        type: "error",
        message: error.response?.data?.message || "Lỗi khi cập nhật tài khoản",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-1 flex-col">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10">
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              <span className="ml-3 text-gray-600">Đang tải...</span>
            </div>
          </main>
        </div>
      </div>
    );
  }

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
                Chỉnh Sửa
              </span>
            </div>

            {/* Page Heading */}
            <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
              <h1 className="text-gray-900 dark:text-white text-3xl font-bold leading-tight tracking-tight min-w-72">
                Chỉnh Sửa Tài Khoản Quản Trị Viên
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
                    Thông Tin Cá Nhân
                  </h3>

                  {/* Avatar Upload */}
                  <div className="flex flex-col">
                    <div className="flex flex-col items-center gap-6 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 px-6 py-10">
                      {avatarPreview || currentAvatar ? (
                        <div className="flex flex-col items-center gap-4">
                          <div
                            className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-20"
                            style={{
                              backgroundImage: `url("${avatarPreview || currentAvatar}")`,
                            }}
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={handleAvatarClick}
                              className="text-sm text-primary hover:text-primary/80"
                            >
                              Đổi ảnh
                            </button>
                            {avatarPreview && (
                              <>
                                <span className="text-gray-400">|</span>
                                <button
                                  type="button"
                                  onClick={handleRemoveAvatar}
                                  className="text-sm text-red-500 hover:text-red-700"
                                >
                                  Xóa ảnh mới
                                </button>
                              </>
                            )}
                          </div>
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
                              ref={avatarInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarChange}
                              className="hidden"
                            />
                          </label>
                        </>
                      )}
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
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
                  disabled={saving}
                  className="flex min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-gray-900 text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">
                    {saving ? "Đang lưu..." : "Lưu Thay Đổi"}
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

export default AdminEditAccount;
