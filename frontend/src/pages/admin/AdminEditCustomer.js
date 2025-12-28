import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi, assetUrl } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminEditCustomer = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const contentRef = useFadeIn(0.6);
  const avatarInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    street: "",
    city: "",
    district: "",
    ward: "",
    customerGroup: "New",
    status: "active",
  });

  const [currentAvatar, setCurrentAvatar] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Load customer data
  useEffect(() => {
    const loadCustomer = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getUserById(id);
        
        if (response.success) {
          const customer = response.data;
          setFormData({
            name: customer.name || "",
            email: customer.email || "",
            phone: customer.phone || "",
            street: customer.address?.street || "",
            city: customer.address?.city || "",
            district: customer.address?.district || "",
            ward: customer.address?.ward || "",
            customerGroup: customer.customerGroup || "New",
            status: customer.status || "active",
          });
          // Set current avatar
          if (customer.avatar) {
            setCurrentAvatar(assetUrl(customer.avatar));
          }
        } else {
          setToast({
            type: "error",
            message: "Không thể tải thông tin khách hàng",
          });
        }
      } catch (error) {
        console.error("Error loading customer:", error);
        setToast({
          type: "error",
          message: "Lỗi khi tải thông tin khách hàng",
        });
      } finally {
        setLoading(false);
      }
    };

    loadCustomer();
  }, [id]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setToast({ type: "error", message: "Vui lòng chọn file ảnh" });
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setToast({ type: "error", message: "Kích thước ảnh không được vượt quá 5MB" });
        return;
      }
      setAvatarFile(file);
      // Create preview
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
      setToast({ type: "error", message: "Vui lòng nhập tên khách hàng" });
      return;
    }

    if (!formData.email.trim()) {
      setToast({ type: "error", message: "Vui lòng nhập email khách hàng" });
      return;
    }

    // Basic email validation
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(formData.email)) {
      setToast({ type: "error", message: "Vui lòng nhập email hợp lệ" });
      return;
    }

    try {
      setSaving(true);

      // Prepare update data as FormData if avatar is uploaded
      let updateData;
      if (avatarFile) {
        updateData = new FormData();
        updateData.append("name", formData.name);
        updateData.append("email", formData.email);
        updateData.append("phone", formData.phone);
        updateData.append("customerGroup", formData.customerGroup);
        updateData.append("avatar", avatarFile);
        
        // Include address if filled
        if (formData.street || formData.city || formData.district || formData.ward) {
          updateData.append("address", JSON.stringify({
            street: formData.street,
            city: formData.city,
            district: formData.district,
            ward: formData.ward,
          }));
        }
      } else {
        updateData = {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          customerGroup: formData.customerGroup,
        };

        // Include address only if at least one field is filled
        if (formData.street || formData.city || formData.district || formData.ward) {
          updateData.address = {
            street: formData.street,
            city: formData.city,
            district: formData.district,
            ward: formData.ward,
          };
        }
      }

      const response = await adminApi.updateUser(id, updateData);

      if (response.success) {
        // Update status separately if needed
        const currentCustomer = await adminApi.getUserById(id);
        if (currentCustomer.success && currentCustomer.data.status !== formData.status) {
          await adminApi.updateUserStatus(id, formData.status);
        }

        setToast({
          type: "success",
          message: "Cập nhật thông tin khách hàng thành công!",
        });
        setTimeout(() => {
          navigate("/admin/customers", { state: { refresh: true } });
        }, 1500);
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể cập nhật thông tin khách hàng",
        });
      }
    } catch (error) {
      console.error("Error updating customer:", error);
      setToast({ 
        type: "error", 
        message: error.response?.data?.message || "Lỗi khi cập nhật thông tin khách hàng" 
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
          <div ref={contentRef} className="mx-auto max-w-4xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white">
                  Chỉnh Sửa Khách Hàng
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Cập nhật thông tin khách hàng
                </p>
              </div>
              <Link
                to="/admin/customers"
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="material-symbols-outlined">arrow_back</span>
                Quay lại
              </Link>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Personal Information */}
                <div className="space-y-6">
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                      Thông Tin Cá Nhân
                    </h2>

                    <div className="space-y-4">
                      {/* Avatar */}
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Ảnh đại diện
                        </label>
                        <div className="mt-2 flex items-center gap-4">
                          <div className="relative">
                            <img
                              src={avatarPreview || currentAvatar || "/default-avatar.png"}
                              alt="Avatar"
                              className="h-20 w-20 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700"
                              onError={(e) => {
                                e.target.src = "/default-avatar.png";
                              }}
                            />
                            {(avatarPreview || avatarFile) && (
                              <button
                                type="button"
                                onClick={handleRemoveAvatar}
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                title="Xóa ảnh"
                              >
                                <span className="material-symbols-outlined !text-sm">close</span>
                              </button>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            <input
                              ref={avatarInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarChange}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={handleAvatarClick}
                              className="px-4 py-2 bg-primary/10 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
                            >
                              {avatarFile ? "Đổi ảnh" : "Tải ảnh lên"}
                            </button>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              JPG, PNG (Max 5MB)
                            </p>
                          </div>
                        </div>
                      </div>
                      {/* Name */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="name"
                        >
                          Họ và tên <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="name"
                          name="name"
                          type="text"
                          required
                          value={formData.name}
                          onChange={handleInputChange}
                          placeholder="Nhập họ và tên"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>

                      {/* Email */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="email"
                        >
                          Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          required
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="Nhập địa chỉ email"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>

                      {/* Phone */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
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
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Account Settings */}
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                      Cài Đặt Tài Khoản
                    </h2>

                    <div className="space-y-4">
                      {/* Customer Group */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="customerGroup"
                        >
                          Nhóm khách hàng
                        </label>
                        <select
                          id="customerGroup"
                          name="customerGroup"
                          value={formData.customerGroup}
                          onChange={handleInputChange}
                          className="form-select flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        >
                          <option value="New">Khách hàng mới</option>
                          <option value="Regular">
                            Khách hàng thường xuyên
                          </option>
                          <option value="VIP">Khách hàng VIP</option>
                        </select>
                      </div>

                      {/* Status Select */}
                      <div>
                        <label
                          htmlFor="status"
                          className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block"
                        >
                          Trạng thái tài khoản
                        </label>
                        <select
                          id="status"
                          name="status"
                          value={formData.status}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-black/30 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                        >
                          <option value="active">Hoạt động</option>
                          <option value="locked">Bị khóa</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Address Information */}
                <div className="space-y-6">
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                      Thông Tin Địa Chỉ
                    </h2>

                    <div className="space-y-4">
                      {/* Street */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="street"
                        >
                          Địa chỉ
                        </label>
                        <input
                          id="street"
                          name="street"
                          type="text"
                          value={formData.street}
                          onChange={handleInputChange}
                          placeholder="Nhập địa chỉ chi tiết"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>

                      {/* City */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="city"
                        >
                          Thành phố
                        </label>
                        <input
                          id="city"
                          name="city"
                          type="text"
                          value={formData.city}
                          onChange={handleInputChange}
                          placeholder="Nhập thành phố"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>

                      {/* District */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="district"
                        >
                          Quận/Huyện
                        </label>
                        <input
                          id="district"
                          name="district"
                          type="text"
                          value={formData.district}
                          onChange={handleInputChange}
                          placeholder="Nhập quận/huyện"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>

                      {/* Ward */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="ward"
                        >
                          Phường/Xã
                        </label>
                        <input
                          id="ward"
                          name="ward"
                          type="text"
                          value={formData.ward}
                          onChange={handleInputChange}
                          placeholder="Nhập phường/xã"
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 flex items-center justify-center gap-2 overflow-hidden rounded-lg h-12 px-4 bg-primary text-black text-base font-bold leading-normal tracking-wide hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined">
                        {saving ? "hourglass_empty" : "save"}
                      </span>
                      <span className="truncate">
                        {saving ? "Đang lưu..." : "Lưu Thay Đổi"}
                      </span>
                    </button>

                    <Link
                      to="/admin/customers"
                      className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      Hủy
                    </Link>
                  </div>
                </div>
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

export default AdminEditCustomer;
