import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { adminApi } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminCreateCustomer = () => {
  const navigate = useNavigate();
  const contentRef = useFadeIn(0.6);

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
    sendEmail: true,
  });

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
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
      setLoading(true);

      const response = await adminApi.createCustomerAccount(formData);

      if (response.success) {
        setToast({
          type: "success",
          message: "Tạo tài khoản khách hàng thành công!",
        });
        setTimeout(() => {
          navigate("/admin/customers");
        }, 2000);
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể tạo tài khoản khách hàng",
        });
      }
    } catch (error) {
      console.error("Error creating customer account:", error);
      setToast({ type: "error", message: "Lỗi khi tạo tài khoản khách hàng" });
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
          <div ref={contentRef} className="mx-auto max-w-4xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white">
                  Thêm Tài Khoản Khách Hàng
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Tạo tài khoản mới cho khách hàng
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

                      {/* Status */}
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="status"
                        >
                          Trạng thái tài khoản
                        </label>
                        <select
                          id="status"
                          name="status"
                          value={formData.status}
                          onChange={handleInputChange}
                          className="form-select flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        >
                          <option value="active">Hoạt động</option>
                          <option value="inactive">Không hoạt động</option>
                          <option value="locked">Đã khóa</option>
                        </select>
                      </div>

                      {/* Send Email */}
                      <div className="flex items-center">
                        <input
                          id="sendEmail"
                          name="sendEmail"
                          type="checkbox"
                          checked={formData.sendEmail}
                          onChange={handleInputChange}
                          className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                        />
                        <label
                          htmlFor="sendEmail"
                          className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300"
                        >
                          Gửi email chào mừng với thông tin đăng nhập
                        </label>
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
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-2 overflow-hidden rounded-lg h-12 px-4 bg-primary text-black text-base font-bold leading-normal tracking-wide hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined">
                        {loading ? "hourglass_empty" : "person_add"}
                      </span>
                      <span className="truncate">
                        {loading ? "Đang tạo..." : "Tạo Tài Khoản"}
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

export default AdminCreateCustomer;
