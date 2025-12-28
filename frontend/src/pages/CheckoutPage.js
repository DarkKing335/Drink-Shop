import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { orderApi, addressApi, authApi, paymentApi } from "../services/api";
import createLogger from "../utils/logger";

const logger = createLogger("CheckoutPage");

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cartItems, clearCart, getCartTotal } = useCart();
  const [formData, setFormData] = useState({
    email: "",
    fullName: "",
    phone: "",
    address: "",
    city: "",
    district: "",
    ward: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [promoCode, setPromoCode] = useState("");
  const [loading, setLoading] = useState(false);

  // Address selection states
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressType, setSelectedAddressType] = useState("default"); // 'default' or 'custom'
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  // Load user addresses and profile on component mount
  useEffect(() => {
    const loadUserData = async () => {
      try {
        setLoadingAddresses(true);

        // Load user profile for contact info first
        const profileResponse = await authApi.getProfile();
        if (profileResponse.success && profileResponse.data) {
          setFormData((prev) => ({
            ...prev,
            email: profileResponse.data.email || prev.email,
            fullName: profileResponse.data.name || prev.fullName,
            phone: profileResponse.data.phone || prev.phone,
          }));
        }

        // Load user addresses
        const addressesResponse = await addressApi.getAddresses();
        if (addressesResponse.success && addressesResponse.data) {
          setAddresses(addressesResponse.data);

          // Find default address
          const defaultAddress = addressesResponse.data.find(
            (addr) => addr.isDefault
          );
          if (defaultAddress) {
            setSelectedAddressId(defaultAddress._id);
            // Auto-fill form with default address (overrides profile data)
            fillFormWithAddress(defaultAddress);
          }
        }
      } catch (error) {
        logger.error("Failed to load user data:", error);
        // If not authenticated, continue with empty form
      } finally {
        setLoadingAddresses(false);
      }
    };

    loadUserData();
  }, []);

  // Function to fill form with selected address
  const fillFormWithAddress = (address) => {
    setFormData((prev) => ({
      ...prev,
      fullName: address.name || prev.fullName,
      phone: address.phone || prev.phone,
      address: address.street || "",
      city: address.city || "",
      district: address.district || "",
      ward: address.ward || "",
    }));
  };

  // Handle address type selection
  const handleAddressTypeChange = (type) => {
    setSelectedAddressType(type);

    if (type === "default") {
      // Find and fill with default address
      const defaultAddress = addresses.find((addr) => addr.isDefault);
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress._id);
        fillFormWithAddress(defaultAddress);
      }
    } else if (type === "custom") {
      // Clear address fields for manual input
      setSelectedAddressId("");
      setFormData((prev) => ({
        ...prev,
        address: "",
        city: "",
        district: "",
        ward: "",
      }));
    }
  };

  // Handle address selection from dropdown
  const handleAddressSelection = (addressId) => {
    setSelectedAddressId(addressId);
    const selectedAddress = addresses.find((addr) => addr._id === addressId);
    if (selectedAddress) {
      fillFormWithAddress(selectedAddress);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => {
      const price =
        typeof item.price === "string"
          ? parseFloat(item.price.replace(/[^\d]/g, ""))
          : item.price;
      return sum + price * item.quantity;
    }, 0);
  };

  const calculateShipping = () => {
    const subtotal = calculateSubtotal();
    return subtotal >= 100000 ? 0 : 15000; // Free shipping over 100k
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateShipping();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (!formData.email || !formData.fullName || !formData.phone) {
      alert("Vui lòng điền đầy đủ thông tin liên hệ");
      setLoading(false);
      return;
    }

    // Address validation based on type
    if (selectedAddressType === "default") {
      if (!selectedAddressId) {
        alert("Vui lòng chọn địa chỉ từ Sổ địa chỉ");
        setLoading(false);
        return;
      }
    } else if (selectedAddressType === "custom") {
      if (
        !formData.address ||
        !formData.city ||
        !formData.district ||
        !formData.ward
      ) {
        alert("Vui lòng điền đầy đủ thông tin địa chỉ giao hàng");
        setLoading(false);
        return;
      }
    }

    if (cartItems.length === 0) {
      alert("Giỏ hàng trống!");
      setLoading(false);
      return;
    }

    try {
      // Prepare order data
      const user = authApi.getCurrentUser();
      const orderData = {
        email: formData.email,
        phone: formData.phone,
        userId: user?._id || null,
        shippingAddress: {
          street: formData.address,
          city: formData.city,
          district: formData.district,
          ward: formData.ward,
          fullName: formData.fullName,
        },
        items: cartItems.map((item) => ({
          productId: item.id,
          name: item.name,
          price:
            typeof item.price === "string"
              ? parseFloat(item.price.replace(/[^\d]/g, ""))
              : item.price,
          quantity: item.quantity,
          size: item.size,
          toppings: item.toppings,
          sugar: item.sugar,
          ice: item.ice,
          image: item.image,
        })),
        subtotal: calculateSubtotal(),
        shippingFee: calculateShipping(),
        tax: 0,
        discount: 0,
        promotionCode: promoCode || null,
        total: calculateTotal(),
        paymentMethod: paymentMethod,
        paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
        notes: "",
      };

      // Handle MOMO payment
      if (paymentMethod === "momo") {
        logger.info("Initiating MOMO payment:", {
          amount: orderData.total,
          email: orderData.email,
        });

        const momoResponse = await paymentApi.createMomoPayment({
          amount: orderData.total,
          orderInfo: `Đơn hàng Drinkify - ${formData.fullName}`,
          orderData: orderData, // Will be encoded in extraData
        });

        if (momoResponse.success && momoResponse.data.payUrl) {
          logger.info("MOMO payment URL received:", momoResponse.data.payUrl);

          // DO NOT clear cart here - user might cancel payment
          // Cart will be cleared by backend after successful payment callback

          // Redirect to MOMO payment page
          window.location.href = momoResponse.data.payUrl;
          return; // Don't continue with normal flow
        } else {
          throw new Error(
            momoResponse.message || "Không thể tạo thanh toán MOMO"
          );
        }
      }

      // Handle COD and other payment methods
      logger.info("Creating order:", orderData);
      const response = await orderApi.createOrder(orderData);

      if (response.success) {
        logger.info("Order created successfully:", response.data);

        // Clear cart after successful order
        await clearCart();

        // Redirect to order success page with orderId
        navigate(`/order-success/${response.data.orderId}`);
      } else {
        throw new Error(response.message || "Order creation failed");
      }
    } catch (error) {
      logger.error("Checkout error:", error);
      alert(
        `Có lỗi xảy ra: ${
          error.response?.data?.message || error.message || "Vui lòng thử lại."
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPromo = () => {
    // TODO: Implement promo code validation with backend
    if (promoCode) {
      alert("Mã giảm giá sẽ được áp dụng khi đặt hàng");
    }
  };

  // Redirect if cart is empty
  if (cartItems.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Giỏ hàng trống</h2>
          <p className="mb-6">
            Vui lòng thêm sản phẩm vào giỏ hàng trước khi thanh toán
          </p>
          <Link
            to="/products"
            className="px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      {/* Simplified Header */}
      <header className="sticky top-0 z-10 flex w-full items-center justify-center border-b border-[#d0e7d9] bg-background-light/80 backdrop-blur-sm">
        <div className="flex w-full max-w-7xl items-center justify-between whitespace-nowrap px-4 py-3 md:px-8">
          <Link to="/" className="flex items-center gap-4">
            <div className="size-6 text-primary">
              <span className="material-symbols-outlined !text-3xl">
                local_bar
              </span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-[#0e1b13]">
              Drinkify
            </h2>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/cart"
              className="hidden text-sm font-medium hover:text-primary sm:block text-[#0e1b13]"
            >
              Quay lại giỏ hàng
            </Link>
            <button className="flex cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-primary/20 text-[#0e1b13] gap-2 text-sm font-bold min-w-0 px-3">
              <span className="material-symbols-outlined text-primary">
                lock
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex w-full flex-1 justify-center py-8 lg:py-12">
        <div className="flex w-full max-w-7xl flex-col-reverse gap-8 px-4 md:px-8 lg:flex-row lg:gap-12">
          {/* Left Column: Main Content */}
          <div className="flex-1">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {/* Breadcrumb */}
              <div className="flex flex-col gap-4">
                <nav className="flex flex-wrap gap-2 text-sm">
                  <Link to="/cart" className="text-primary hover:underline">
                    Giỏ hàng
                  </Link>
                  <span className="text-gray-400">/</span>
                  <span className="font-bold text-[#0e1b13]">
                    Thông tin giao hàng
                  </span>
                  <span className="text-gray-400">/</span>
                  <span className="text-gray-400">Thanh toán</span>
                </nav>
                <h1 className="text-3xl font-extrabold tracking-tighter text-[#0e1b13]">
                  Thông tin giao hàng
                </h1>
              </div>

              {/* Contact Information */}
              <div className="rounded-xl border border-[#d0e7d9] bg-white p-6">
                <h2 className="text-lg font-bold text-[#0e1b13]">
                  Thông tin liên hệ
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col col-span-1 sm:col-span-2">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Email
                    </p>
                    <input
                      className="form-input w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      placeholder="Nhập email của bạn"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                    />
                  </label>
                  <label className="flex flex-col">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Họ và tên
                    </p>
                    <input
                      className="form-input w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      placeholder="Nguyễn Văn A"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      required
                    />
                  </label>
                  <label className="flex flex-col">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Số điện thoại
                    </p>
                    <input
                      className="form-input w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      placeholder="09xxxxxxxx"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                    />
                  </label>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="rounded-xl border border-[#d0e7d9] bg-white p-6">
                <h2 className="text-lg font-bold text-[#0e1b13]">
                  Địa chỉ giao hàng
                </h2>

                {/* Address Type Selection */}
                <div className="mt-4">
                  <p className="text-sm font-medium pb-3 text-[#0e1b13]">
                    Chọn loại địa chỉ
                  </p>
                  <div className="flex gap-6">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="addressType"
                        value="default"
                        checked={selectedAddressType === "default"}
                        onChange={(e) =>
                          handleAddressTypeChange(e.target.value)
                        }
                        className="mr-2 text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-[#0e1b13]">
                        Sử dụng địa chỉ từ Sổ địa chỉ
                      </span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="addressType"
                        value="custom"
                        checked={selectedAddressType === "custom"}
                        onChange={(e) =>
                          handleAddressTypeChange(e.target.value)
                        }
                        className="mr-2 text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-[#0e1b13]">
                        Điền địa chỉ khác
                      </span>
                    </label>
                  </div>
                </div>

                {/* Address Selection Dropdown (only show if using default addresses) */}
                {selectedAddressType === "default" && (
                  <div className="mt-4">
                    <label className="flex flex-col">
                      <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                        Chọn địa chỉ từ Sổ địa chỉ
                      </p>
                      {loadingAddresses ? (
                        <div className="text-sm text-gray-500">
                          Đang tải địa chỉ...
                        </div>
                      ) : addresses.length > 0 ? (
                        <select
                          className="form-select w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                          value={selectedAddressId}
                          onChange={(e) =>
                            handleAddressSelection(e.target.value)
                          }
                        >
                          <option value="">Chọn địa chỉ</option>
                          {addresses.map((addr) => (
                            <option key={addr._id} value={addr._id}>
                              {addr.address}, {addr.ward}, {addr.district},{" "}
                              {addr.city}
                              {addr.isDefault && " (Mặc định)"}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-sm text-gray-500">
                          Bạn chưa có địa chỉ nào.
                          <Link
                            to="/profile"
                            className="text-primary hover:underline ml-1"
                          >
                            Thêm địa chỉ mới
                          </Link>
                        </div>
                      )}
                    </label>
                  </div>
                )}

                {/* Address Form Fields */}
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col col-span-1 sm:col-span-2">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Địa chỉ cụ thể
                    </p>
                    <input
                      className="form-input w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      placeholder="Số nhà, tên đường..."
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      disabled={selectedAddressType === "default"}
                      required
                    />
                  </label>
                  <label className="flex flex-col">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Tỉnh/Thành phố
                    </p>
                    <select
                      className="form-select w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      disabled={selectedAddressType === "default"}
                      required
                    >
                      <option value="">Chọn Tỉnh/Thành phố</option>
                      <option value="hanoi">Hà Nội</option>
                      <option value="hcm">TP. Hồ Chí Minh</option>
                      <option value="danang">Đà Nẵng</option>
                    </select>
                  </label>
                  <label className="flex flex-col">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Quận/Huyện
                    </p>
                    <select
                      className="form-select w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      name="district"
                      value={formData.district}
                      onChange={handleInputChange}
                      disabled={selectedAddressType === "default"}
                      required
                    >
                      <option value="">Chọn Quận/Huyện</option>
                      <option value="quan1">Quận 1</option>
                      <option value="quan2">Quận 2</option>
                    </select>
                  </label>
                  <label className="flex flex-col col-span-1 sm:col-span-2">
                    <p className="text-sm font-medium pb-2 text-[#0e1b13]">
                      Phường/Xã
                    </p>
                    <select
                      className="form-select w-full rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm text-[#0e1b13]"
                      name="ward"
                      value={formData.ward}
                      onChange={handleInputChange}
                      disabled={selectedAddressType === "default"}
                      required
                    >
                      <option value="">Chọn Phường/Xã</option>
                      <option value="phuong1">Phường 1</option>
                      <option value="phuong2">Phường 2</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-xl border border-[#d0e7d9] bg-white p-6">
                <h2 className="text-lg font-bold text-[#0e1b13]">
                  Phương thức thanh toán
                </h2>
                <div className="mt-4 space-y-3">
                  {/* Credit Card */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-lg p-4 transition-colors ${
                      paymentMethod === "credit_card"
                        ? "border-2 border-primary bg-primary/10"
                        : "border border-[#d0e7d9] hover:border-primary"
                    }`}
                  >
                    <input
                      className="form-radio text-primary focus:ring-primary/50"
                      type="radio"
                      name="payment_method"
                      value="credit_card"
                      checked={paymentMethod === "credit_card"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-[#0e1b13]">
                        Thẻ Tín dụng/Ghi nợ
                      </p>
                      <p className="text-xs text-gray-600">
                        Thanh toán an toàn qua cổng thanh toán
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-gray-500">
                        credit_card
                      </span>
                    </div>
                  </label>

                  {/* E-wallet */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-lg p-4 transition-colors ${
                      paymentMethod === "momo"
                        ? "border-2 border-primary bg-primary/10"
                        : "border border-[#d0e7d9] hover:border-primary"
                    }`}
                  >
                    <input
                      className="form-radio text-primary focus:ring-primary/50"
                      type="radio"
                      name="payment_method"
                      value="momo"
                      checked={paymentMethod === "momo"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-[#0e1b13]">Ví điện tử</p>
                      <p className="text-xs text-gray-600">MoMo, ZaloPay</p>
                    </div>
                    <span className="material-symbols-outlined text-gray-500">
                      account_balance_wallet
                    </span>
                  </label>

                  {/* COD */}
                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-lg p-4 transition-colors ${
                      paymentMethod === "cod"
                        ? "border-2 border-primary bg-primary/10"
                        : "border border-[#d0e7d9] hover:border-primary"
                    }`}
                  >
                    <input
                      className="form-radio text-primary focus:ring-primary/50"
                      type="radio"
                      name="payment_method"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-[#0e1b13]">
                        Thanh toán khi nhận hàng (COD)
                      </p>
                    </div>
                    <span className="material-symbols-outlined text-gray-500">
                      local_shipping
                    </span>
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl h-12 bg-primary text-black gap-2 text-base font-bold shadow-lg shadow-primary/20 transition-transform duration-200 hover:scale-[1.02] sm:w-auto px-10 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>
                    {loading ? "Đang xử lý..." : "Tiếp tục đến thanh toán"}
                  </span>
                  {!loading && (
                    <span className="material-symbols-outlined">
                      arrow_forward
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Order Summary */}
          <div className="w-full lg:w-1/3 lg:max-w-sm">
            <div className="sticky top-24 rounded-xl border border-[#d0e7d9] bg-white p-6">
              <h2 className="text-xl font-bold text-[#0e1b13]">
                Tóm tắt đơn hàng
              </h2>

              {/* Order Items */}
              <div className="mt-6 space-y-4">
                {cartItems.map((item) => {
                  const price =
                    typeof item.price === "string"
                      ? parseFloat(item.price.replace(/[^\d]/g, ""))
                      : item.price;

                  // Build options string
                  const options = [];
                  if (item.size) options.push(`Size ${item.size}`);
                  if (item.sugar) options.push(`${item.sugar}% Đường`);
                  if (item.ice) options.push(`${item.ice}% Đá`);
                  if (item.toppings && item.toppings.length > 0)
                    options.push(item.toppings.join(", "));
                  const optionsText =
                    options.length > 0 ? options.join(" / ") : null;

                  return (
                    <div key={item.id} className="flex items-center gap-4">
                      <div className="relative">
                        <img
                          className="h-16 w-16 rounded-lg object-cover"
                          src={item.image}
                          alt={item.name}
                        />
                        <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-black">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-[#0e1b13]">
                          {item.name}
                        </p>
                        {optionsText && (
                          <p className="text-sm text-gray-600">{optionsText}</p>
                        )}
                      </div>
                      <p className="font-semibold text-[#0e1b13]">
                        {(price * item.quantity).toLocaleString("vi-VN")}đ
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="my-6 border-t border-dashed border-[#d0e7d9]"></div>

              {/* Promo Code */}
              <div className="flex items-center gap-3">
                <input
                  className="form-input flex-1 rounded-lg border-[#d0e7d9] bg-background-light focus:border-primary focus:ring-primary/50 text-sm h-11 text-[#0e1b13]"
                  placeholder="Mã giảm giá"
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="flex h-11 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary/20 text-[#0e1b13] text-sm font-bold px-4 hover:bg-primary/30"
                >
                  Áp dụng
                </button>
              </div>

              <div className="my-6 border-t border-dashed border-[#d0e7d9]"></div>

              {/* Price Summary */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <p>Tạm tính</p>
                  <p className="text-[#0e1b13]">
                    {calculateSubtotal().toLocaleString("vi-VN")}đ
                  </p>
                </div>
                <div className="flex justify-between text-gray-600">
                  <p>Phí vận chuyển</p>
                  <p className="text-[#0e1b13]">
                    {calculateShipping().toLocaleString("vi-VN")}đ
                  </p>
                </div>
              </div>

              <div className="my-6 border-t border-[#d0e7d9]"></div>

              {/* Total */}
              <div className="flex items-baseline justify-between">
                <p className="text-lg font-bold text-[#0e1b13]">Tổng cộng</p>
                <p className="text-2xl font-extrabold text-primary">
                  {calculateTotal().toLocaleString("vi-VN")}đ
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CheckoutPage;
