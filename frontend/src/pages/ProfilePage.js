import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { authApi, addressApi } from "../services/api";
import Toast from "../components/Toast";
import { useFadeIn, useStaggerAnimation } from "../hooks/useGsapAnimation";
import createLogger from "../utils/logger";

const logger = createLogger("ProfilePage");

const ProfilePage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("account");

  // Toast state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  // Animation refs
  const contentRef = useFadeIn(0.6);
  const menuRef = useStaggerAnimation(0.05, 0.3);

  // Form states
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
    dob: "",
  });

  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const [avatarPreview, setAvatarPreview] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDnetWkbGgROkHk75Gl5XnrcISUZPjYU9_RQN2RPBl7l7Ls1kr6TXlc5-d13ZXwW3H0rHiN55UGyaokK06uNle_ZmfYR4nYYdQBO6i-nQrxi81NWYwqLvzC_wbXQbG4fELp3EHFBBJN9i5D8369f2nslawItokSAEg9btexKs1IotORkvTmoHqeMB25LTBYlLAJrpEzfoCw1zquku3U-08ZcoCb2j0vDDYhgBrMMqbXQcFrxxfvFUTJVTFc7jqfC5yKpUvvpcdP2ETx"
  );

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  const userData = {
    name: profileData.name,
    email: profileData.email,
    phone: profileData.phone,
    dob: profileData.dob,
    avatar: avatarPreview,
    membershipTier: "Thành viên Vàng",
  };

  // Fetch profile data on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await authApi.getProfile();

        if (response.success && response.data) {
          setProfileData({
            name: response.data.name || "",
            email: response.data.email || "",
            phone: response.data.phone || "",
            dob: response.data.dateOfBirth
              ? new Date(response.data.dateOfBirth).toLocaleDateString("vi-VN")
              : "",
          });

          if (response.data.avatar) {
            // Construct full avatar URL like in api.js
            const avatarPath = response.data.avatar;
            const fullAvatarUrl = avatarPath.startsWith("http")
              ? avatarPath
              : `${
                  process.env.REACT_APP_API_URL || "http://localhost:5002/api"
                }${avatarPath}`.replace("/api", "");
            setAvatarPreview(fullAvatarUrl);
          }

          logger.info("Profile fetched successfully");
        }
      } catch (error) {
        logger.error("Failed to fetch profile:", error);
        setToastMessage("Không thể tải thông tin người dùng");
        setToastType("error");
        setShowToast(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Fetch addresses on mount
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const response = await addressApi.getAddresses();
        if (response.success && response.data) {
          setAddresses(response.data);
        }
      } catch (error) {
        logger.error("Failed to fetch addresses:", error);
      }
    };

    fetchAddresses();
  }, []);

  const [addresses, setAddresses] = useState([]);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressForm, setAddressForm] = useState({
    label: "",
    name: "",
    phone: "",
    street: "",
    ward: "",
    district: "",
    city: "",
    isDefault: false,
  });

  // Handler Functions
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    try {
      // Validate form data before API call
      if (!profileData.name || !profileData.name.trim()) {
        setToastMessage("Tên không được để trống!");
        setToastType("error");
        setShowToast(true);
        return;
      }

      if (!profileData.email || !profileData.email.trim()) {
        setToastMessage("Email không được để trống!");
        setToastType("error");
        setShowToast(true);
        return;
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(profileData.email)) {
        setToastMessage("Email không hợp lệ!");
        setToastType("error");
        setShowToast(true);
        return;
      }

      // Prepare update data
      const updateData = {
        name: profileData.name.trim(),
        email: profileData.email.trim(),
        phone: profileData.phone?.trim() || "",
      };

      const response = await authApi.updateProfile(updateData);

      if (response.success) {
        setToastMessage("Cập nhật thông tin thành công!");
        setToastType("success");
        setShowToast(true);
        setIsEditing(false);
        logger.info("Profile updated successfully:", response.data);
      }
    } catch (error) {
      logger.error("Profile update error:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Có lỗi xảy ra khi cập nhật thông tin!";
      setToastMessage(errorMessage);
      setToastType("error");
      setShowToast(true);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setToastMessage("Vui lòng chọn file ảnh!");
      setToastType("error");
      setShowToast(true);
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setToastMessage("Kích thước ảnh không được vượt quá 5MB!");
      setToastType("error");
      setShowToast(true);
      return;
    }

    try {
      // Show preview immediately
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);

      // Upload to backend
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await authApi.uploadAvatar(formData);

      if (response.success && response.data.avatar) {
        // Use the full URL constructed in api.js
        const avatarPath = response.data.avatar;
        const fullAvatarUrl = avatarPath.startsWith("http")
          ? avatarPath
          : `${
              process.env.REACT_APP_API_URL || "http://localhost:5002/api"
            }${avatarPath}`.replace("/api", "");
        setAvatarPreview(fullAvatarUrl);
        setToastMessage("Ảnh đại diện đã được cập nhật!");
        setToastType("success");
        setShowToast(true);
        logger.info("Avatar uploaded successfully");
      }
    } catch (error) {
      logger.error("Avatar upload error:", error);
      setToastMessage("Không thể cập nhật ảnh đại diện. Vui lòng thử lại!");
      setToastType("error");
      setShowToast(true);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    // Validation
    if (!passwordData.current) {
      setToastMessage("Vui lòng nhập mật khẩu hiện tại!");
      setToastType("error");
      setShowToast(true);
      return;
    }

    if (passwordData.new.length < 6) {
      setToastMessage("Mật khẩu mới phải có ít nhất 6 ký tự!");
      setToastType("error");
      setShowToast(true);
      return;
    }

    if (passwordData.new !== passwordData.confirm) {
      setToastMessage("Mật khẩu xác nhận không khớp!");
      setToastType("error");
      setShowToast(true);
      return;
    }

    try {
      const response = await authApi.changePassword({
        currentPassword: passwordData.current,
        newPassword: passwordData.new,
      });

      if (response.success) {
        setToastMessage("Đổi mật khẩu thành công!");
        setToastType("success");
        setShowToast(true);
        setPasswordData({ current: "", new: "", confirm: "" });
        logger.info("Password changed successfully");
      }
    } catch (error) {
      logger.error("Password change error:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Không thể đổi mật khẩu. Vui lòng thử lại!";
      setToastMessage(errorMessage);
      setToastType("error");
      setShowToast(true);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await addressApi.deleteAddress(id);
      setAddresses(addresses.filter((addr) => addr._id !== id));
      setToastMessage("Đã xóa địa chỉ!");
      setToastType("success");
      setShowToast(true);
      logger.info("Address deleted:", id);
    } catch (error) {
      logger.error("Delete address error:", error);
      setToastMessage("Không thể xóa địa chỉ!");
      setToastType("error");
      setShowToast(true);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await addressApi.setDefaultAddress(id);
      setAddresses(
        addresses.map((addr) => ({
          ...addr,
          isDefault: addr._id === id,
        }))
      );
      setToastMessage("Đã đặt địa chỉ mặc định!");
      setToastType("success");
      setShowToast(true);
      logger.info("Default address set:", id);
    } catch (error) {
      logger.error("Set default address error:", error);
      setToastMessage("Không thể đặt địa chỉ mặc định!");
      setToastType("error");
      setShowToast(true);
    }
  };

  const handleAddAddress = () => {
    setEditingAddress(null);
    setAddressForm({
      label: "",
      name: "",
      phone: "",
      street: "",
      ward: "",
      district: "",
      city: "",
      isDefault: false,
    });
    setShowAddressModal(true);
  };

  const handleEditAddress = (address) => {
    setEditingAddress(address);
    setAddressForm({
      label: address.label,
      name: address.name,
      phone: address.phone,
      street: address.street,
      ward: address.ward || "",
      district: address.district,
      city: address.city,
      isDefault: address.isDefault,
    });
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();

    try {
      console.log("Address form data:", addressForm); // Debug log

      const addressData = { ...addressForm };
      console.log("Sending address data:", addressData); // Debug log

      if (editingAddress) {
        // Update
        console.log("Updating address:", editingAddress._id);
        const response = await addressApi.updateAddress(
          editingAddress._id,
          addressData
        );
        setAddresses(
          addresses.map((addr) =>
            addr._id === editingAddress._id ? response.data : addr
          )
        );
        setToastMessage("Cập nhật địa chỉ thành công!");
      } else {
        // Create
        console.log("Creating new address");
        const response = await addressApi.createAddress(addressData);
        console.log("Create response:", response);
        setAddresses([...addresses, response.data]);
        setToastMessage("Thêm địa chỉ thành công!");
      }

      setToastType("success");
      setShowToast(true);
      setShowAddressModal(false);
      logger.info("Address saved successfully");
    } catch (error) {
      console.error("Save address error details:", error);
      console.error("Error response:", error.response?.data);
      setToastMessage("Không thể lưu địa chỉ!");
      setToastType("error");
      setShowToast(true);
    }
  };

  const handleLogout = () => {
    // TODO: Clear user session/context
    setToastMessage("Đăng xuất thành công!");
    setToastType("success");
    setShowToast(true);
    logger.info("User logged out");
    setTimeout(() => {
      navigate("/");
    }, 1500);
  };

  const handleViewOrder = (orderId) => {
    logger.info("View order:", orderId);
    navigate(`/orders/${orderId}`);
  };

  const handleReorder = (orderId) => {
    setToastMessage("Đã thêm sản phẩm vào giỏ hàng!");
    setToastType("success");
    setShowToast(true);
    logger.info("Reorder:", orderId);
  };

  return (
    <main className="flex-1 px-4 py-8 sm:px-6 md:px-8 lg:py-12">
      <div ref={contentRef} className="mx-auto max-w-7xl">
        {/* Breadcrumb */}
        <nav className="flex mb-8 text-sm text-gray-500">
          <a className="hover:text-primary transition-colors" href="/">
            Trang chủ
          </a>
          <span className="mx-2">/</span>
          <span className="text-[#0e1b13] font-medium">Hồ sơ người dùng</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-3 space-y-6">
            {/* User Profile Card */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm flex flex-col items-center text-center">
              <div
                className="size-24 bg-center bg-no-repeat aspect-square bg-cover rounded-full mb-4 border-4 border-background-light relative cursor-pointer group"
                style={{ backgroundImage: `url("${userData.avatar}")` }}
              >
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-full"
                >
                  <span className="material-symbols-outlined text-white">
                    photo_camera
                  </span>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
              </div>
              <h3 className="text-xl font-bold text-[#0e1b13]">
                {userData.name}
              </h3>
              <p className="text-sm text-gray-500 mb-3">{userData.email}</p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-bold">
                <span className="material-symbols-outlined !text-sm">
                  workspace_premium
                </span>
                {userData.membershipTier}
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm">
              <nav ref={menuRef} className="flex flex-col p-2">
                <button
                  onClick={() => setActiveTab("account")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === "account"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span className="material-symbols-outlined">person</span>
                  Thông tin tài khoản
                </button>
                <button
                  onClick={() => setActiveTab("orders")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === "orders"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span className="material-symbols-outlined">
                    receipt_long
                  </span>
                  Lịch sử đơn hàng
                </button>
                <button
                  onClick={() => setActiveTab("addresses")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === "addresses"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span className="material-symbols-outlined">map</span>
                  Sổ địa chỉ
                </button>
                <button
                  onClick={() => setActiveTab("password")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === "password"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span className="material-symbols-outlined">lock</span>
                  Đổi mật khẩu
                </button>
                <div className="h-px bg-gray-100 my-2"></div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined">logout</span>
                  Đăng xuất
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-9 space-y-8">
            {/* Account Information Tab */}
            {activeTab === "account" && (
              <div className="bg-white rounded-xl p-6 md:p-8 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-[#0e1b13]">
                    Thông tin cá nhân
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-sm font-semibold text-primary hover:text-green-600 transition-colors"
                  >
                    {isEditing ? "Hủy" : "Chỉnh sửa"}
                  </button>
                </div>
                <form
                  onSubmit={handleProfileUpdate}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="fullname"
                    >
                      Họ và tên
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        badge
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="fullname"
                        type="text"
                        value={profileData.name}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            name: e.target.value,
                          })
                        }
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="email"
                    >
                      Email
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        mail
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="email"
                        type="email"
                        value={profileData.email}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            email: e.target.value,
                          })
                        }
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="phone"
                    >
                      Số điện thoại
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        call
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="phone"
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            phone: e.target.value,
                          })
                        }
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="dob"
                    >
                      Ngày sinh
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        calendar_today
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="dob"
                        type="text"
                        value={profileData.dob}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            dob: e.target.value,
                          })
                        }
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2 pt-2">
                    {isEditing && (
                      <button
                        type="submit"
                        className="bg-primary text-[#0e1b13] px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-green-400 transition-colors shadow-sm"
                      >
                        Lưu thay đổi
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === "addresses" && (
              <div className="bg-white rounded-xl p-6 md:p-8 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-[#0e1b13]">
                    Địa chỉ giao hàng
                  </h2>
                  <button
                    onClick={handleAddAddress}
                    className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-green-600 transition-colors"
                  >
                    <span className="material-symbols-outlined !text-lg">
                      add
                    </span>
                    Thêm địa chỉ mới
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((address) => (
                    <div
                      key={address._id}
                      className={`relative rounded-lg p-4 ${
                        address.isDefault
                          ? "border-2 border-primary bg-primary/5"
                          : "border border-gray-200 hover:border-gray-300"
                      } transition-colors`}
                    >
                      {address.isDefault && (
                        <div className="absolute top-4 right-4 text-primary">
                          <span className="material-symbols-outlined">
                            check_circle
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-[#0e1b13]">
                          {address.label}
                        </span>
                        {address.isDefault && (
                          <span className="text-xs bg-primary text-[#0e1b13] px-2 py-0.5 rounded font-bold">
                            Mặc định
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-gray-800 mb-1">
                        {address.name} - {address.phone}
                      </p>
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {address.street}
                        {address.ward && `, ${address.ward}`},{" "}
                        {address.district}, {address.city}
                      </p>
                      <div className="flex gap-4 text-sm font-medium">
                        <button
                          onClick={() => handleEditAddress(address)}
                          className="text-gray-600 hover:text-primary transition-colors"
                        >
                          Chỉnh sửa
                        </button>
                        {!address.isDefault ? (
                          <>
                            <button
                              onClick={() => handleSetDefault(address._id)}
                              className="text-gray-600 hover:text-primary transition-colors"
                            >
                              Đặt làm mặc định
                            </button>
                            <button
                              onClick={() => handleDeleteAddress(address._id)}
                              className="text-red-500 hover:text-red-600 transition-colors"
                            >
                              Xóa
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleDeleteAddress(address.id)}
                            className="text-red-500 hover:text-red-600 transition-colors"
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Change Password Tab */}
            {activeTab === "password" && (
              <div className="bg-white rounded-xl p-6 md:p-8 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-[#0e1b13]">
                    Đổi mật khẩu
                  </h2>
                </div>
                <form
                  onSubmit={handlePasswordChange}
                  className="max-w-md space-y-6"
                >
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="current-password"
                    >
                      Mật khẩu hiện tại
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        lock
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="current-password"
                        type="password"
                        placeholder="Nhập mật khẩu hiện tại"
                        value={passwordData.current}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            current: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="new-password"
                    >
                      Mật khẩu mới
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        lock
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="new-password"
                        type="password"
                        placeholder="Nhập mật khẩu mới"
                        value={passwordData.new}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            new: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label
                      className="text-sm font-medium text-gray-700"
                      htmlFor="confirm-password"
                    >
                      Xác nhận mật khẩu mới
                    </label>
                    <div className="flex items-center rounded-lg bg-gray-50 px-4 py-3 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <span className="material-symbols-outlined text-gray-400 mr-2 !text-xl">
                        lock
                      </span>
                      <input
                        className="bg-transparent border-none p-0 text-sm text-[#0e1b13] placeholder:text-gray-400 focus:ring-0 w-full outline-none"
                        id="confirm-password"
                        type="password"
                        placeholder="Nhập lại mật khẩu mới"
                        value={passwordData.confirm}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            confirm: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="bg-primary text-[#0e1b13] px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-green-400 transition-colors shadow-sm"
                    >
                      Đổi mật khẩu
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Address Modal */}
        {showAddressModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-[#0e1b13]">
                  {editingAddress ? "Chỉnh sửa địa chỉ" : "Thêm địa chỉ mới"}
                </h3>
                <button
                  onClick={() => setShowAddressModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nhãn địa chỉ
                  </label>
                  <input
                    type="text"
                    value={addressForm.label}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, label: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Ví dụ: Nhà riêng, Công ty"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    value={addressForm.name}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Đường
                  </label>
                  <input
                    type="text"
                    value={addressForm.street}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, street: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder="Số nhà, tên đường"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phường/Xã
                    </label>
                    <input
                      type="text"
                      value={addressForm.ward}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, ward: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quận/Huyện
                    </label>
                    <input
                      type="text"
                      value={addressForm.district}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          district: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tỉnh/Thành phố
                  </label>
                  <input
                    type="text"
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                    required
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={addressForm.isDefault}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        isDefault: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                  />
                  <label
                    htmlFor="isDefault"
                    className="ml-2 text-sm text-gray-700"
                  >
                    Đặt làm địa chỉ mặc định
                  </label>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-primary text-white hover:bg-green-600 rounded-lg transition-colors"
                  >
                    {editingAddress ? "Cập nhật" : "Thêm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {showToast && (
          <Toast
            message={toastMessage}
            type={toastType}
            onClose={() => setShowToast(false)}
          />
        )}
      </div>
    </main>
  );
};

export default ProfilePage;
