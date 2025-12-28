import React, { useState, useEffect } from "react";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { productsApi, adminApi, orderApi } from "../../services/api";
import { useFadeIn } from "../../hooks/useGsapAnimation";
import Toast from "../../components/Toast";

const AdminCreateOrder = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [customerAddress, setCustomerAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Tiền mặt");
  const [deliveryMethod, setDeliveryMethod] = useState("Giao hàng tận nơi");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [createdOrderId, setCreatedOrderId] = useState(null);
  const contentRef = useFadeIn(0.6);

  // Load products and customers
  useEffect(() => {
    loadProducts();
    loadCustomers();
  }, []);

  // Filter products based on search
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(
        (product) =>
          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProducts(filtered);
    }
  }, [searchTerm, products]);

  const loadProducts = async () => {
    try {
      const response = await productsApi.getProducts();
      if (response.success) {
        setProducts(response.data || []);
        setFilteredProducts(response.data || []);
      }
    } catch (error) {
      console.error("Error loading products:", error);
      setToast({ type: "error", message: "Không thể tải danh sách sản phẩm" });
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await adminApi.getAllUsers({ role: "User" });
      if (response.success) {
        setCustomers(response.data || []);
      }
    } catch (error) {
      console.error("Error loading customers:", error);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find((item) => item.product._id === product._id);
    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(
      cart.map((item) =>
        item.product._id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.product._id !== productId));
  };

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setCustomerSearch(`${customer.name} - ${customer.email}`);
  };

  const handleCustomerSearch = (value) => {
    setCustomerSearch(value);
    if (!value.trim()) {
      setSelectedCustomer(null);
    }
  };

  const calculateSubtotal = () => {
    return cart.reduce(
      (total, item) => total + item.product.price * item.quantity,
      0
    );
  };

  const calculateShipping = () => {
    return deliveryMethod === "Giao hàng tận nơi" ? 15000 : 0;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateShipping();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const handleCreateOrder = async () => {
    if (cart.length === 0) {
      setToast({
        type: "error",
        message: "Vui lòng chọn ít nhất một sản phẩm",
      });
      return;
    }

    if (!selectedCustomer) {
      setToast({ type: "error", message: "Vui lòng chọn khách hàng" });
      return;
    }

    if (!customerAddress.trim()) {
      setToast({ type: "error", message: "Vui lòng nhập địa chỉ giao hàng" });
      return;
    }

    try {
      setLoading(true);

      const orderData = {
        items: cart.map((item) => ({
          productId: item.product._id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        email: selectedCustomer.email,
        phone: selectedCustomer.phone || "",
        shippingAddress: {
          street: customerAddress,
          city: "Hồ Chí Minh", // Default city, can be made configurable
        },
        subtotal: calculateSubtotal(),
        total: calculateTotal(),
        shippingFee: calculateShipping(),
        paymentMethod: paymentMethod.toLowerCase(),
        notes: orderNotes.trim() || `Đơn hàng tạo bởi admin cho khách hàng ${selectedCustomer.name}`,
      };

      const response = await orderApi.createOrder(orderData);

      if (response.success) {
        const orderId = response.data?.orderId || response.data?._id;
        setCreatedOrderId(orderId);
        setToast({ 
          type: "success", 
          message: `Tạo đơn hàng ${orderId || ''} thành công!` 
        });
        
        // Reset form
        setCart([]);
        setSelectedCustomer(null);
        setCustomerSearch("");
        setCustomerAddress("");
        setOrderNotes("");
        setPaymentMethod("Tiền mặt");
        setDeliveryMethod("Giao hàng tận nơi");
      } else {
        setToast({
          type: "error",
          message: response.message || "Không thể tạo đơn hàng",
        });
      }
    } catch (error) {
      console.error("Error creating order:", error);
      setToast({ type: "error", message: "Lỗi khi tạo đơn hàng" });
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
            <h1 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white mb-8">
              Tạo Đơn Hàng Mới
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column - Product Selection & Customer Info */}
              <div className="lg:col-span-2 space-y-6">
                {/* Product Selection */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                    Chọn Sản Phẩm
                  </h2>

                  {/* Search */}
                  <div className="relative mb-4">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                      search
                    </span>
                    <input
                      type="text"
                      placeholder="Tìm sản phẩm..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-12 placeholder:text-gray-400 dark:placeholder:text-gray-500 pl-12 pr-4 text-base font-normal"
                    />
                  </div>

                  {/* Products Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-96 overflow-y-auto pr-2">
                    {filteredProducts.map((product) => (
                      <div
                        key={product._id}
                        onClick={() => addToCart(product)}
                        className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 flex flex-col items-center text-center cursor-pointer hover:border-primary dark:hover:border-primary transition-colors"
                      >
                        <div
                          className="bg-center bg-no-repeat aspect-square bg-cover rounded-md w-full mb-2"
                          style={{
                            backgroundImage: `url("${
                              product.image || "https://via.placeholder.com/150"
                            }")`,
                          }}
                        />
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          {product.name}
                        </p>
                        <p className="text-xs font-semibold text-primary">
                          {formatCurrency(product.price)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Customer Information */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                      Thông Tin Khách Hàng
                    </h2>
                    <button className="text-sm font-semibold text-primary hover:underline">
                      Thêm khách hàng mới
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* Customer Search */}
                    <div>
                      <label
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                        htmlFor="customer-search"
                      >
                        Tìm khách hàng
                      </label>
                      <input
                        id="customer-search"
                        type="text"
                        placeholder="Nhập tên hoặc email"
                        value={customerSearch}
                        onChange={(e) => handleCustomerSearch(e.target.value)}
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                      />
                      {/* Customer suggestions dropdown */}
                      {customerSearch && !selectedCustomer && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-black/90 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                          {customers
                            .filter(
                              (customer) =>
                                customer.name
                                  .toLowerCase()
                                  .includes(customerSearch.toLowerCase()) ||
                                customer.email
                                  .toLowerCase()
                                  .includes(customerSearch.toLowerCase())
                            )
                            .slice(0, 5)
                            .map((customer) => (
                              <div
                                key={customer._id}
                                onClick={() => selectCustomer(customer)}
                                className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <div className="font-medium">
                                  {customer.name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {customer.email}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Customer Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="customer-name"
                        >
                          Tên khách hàng
                        </label>
                        <input
                          id="customer-name"
                          type="text"
                          value={selectedCustomer?.name || ""}
                          disabled
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-black/30 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>
                      <div>
                        <label
                          className="text-sm font-medium text-gray-700 dark:text-gray-300"
                          htmlFor="customer-phone"
                        >
                          Số điện thoại
                        </label>
                        <input
                          id="customer-phone"
                          type="text"
                          value={selectedCustomer?.phone || ""}
                          disabled
                          className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-black/30 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                        />
                      </div>
                    </div>

                    {/* Delivery Address */}
                    <div>
                      <label
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                        htmlFor="customer-address"
                      >
                        Địa chỉ giao hàng
                      </label>
                      <input
                        id="customer-address"
                        type="text"
                        placeholder="Nhập địa chỉ"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                      />
                    </div>

                    {/* Order Notes */}
                    <div>
                      <label
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                        htmlFor="order-notes"
                      >
                        Ghi chú đơn hàng
                      </label>
                      <textarea
                        id="order-notes"
                        placeholder="Nhập ghi chú cho đơn hàng (tùy chọn)"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        rows={3}
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-base font-normal mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Order Details */}
              <div className="lg:col-span-1">
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 p-6 sticky top-8">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                    Chi Tiết Đơn Hàng
                  </h2>

                  {/* Cart Items */}
                  <div className="space-y-4 mb-6">
                    {cart.length === 0 ? (
                      <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                        Chưa có sản phẩm nào
                      </p>
                    ) : (
                      cart.map((item) => (
                        <div
                          key={item.product._id}
                          className="flex items-center gap-4"
                        >
                          <div
                            className="bg-center bg-no-repeat aspect-square bg-cover rounded-md w-14 h-14 flex-shrink-0"
                            style={{
                              backgroundImage: `url("${
                                item.product.image ||
                                "https://via.placeholder.com/150"
                              }")`,
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                              {item.product.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {formatCurrency(item.product.price)}
                            </p>
                          </div>
                          <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-md">
                            <button
                              onClick={() =>
                                updateQuantity(
                                  item.product._id,
                                  item.quantity - 1
                                )
                              }
                              className="px-2 py-1 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-l-md"
                            >
                              -
                            </button>
                            <span className="px-3 text-sm font-medium">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(
                                  item.product._id,
                                  item.quantity + 1
                                )
                              }
                              className="px-2 py-1 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-r-md"
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product._id)}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <span className="material-symbols-outlined text-xl">
                              delete
                            </span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Payment & Delivery Options */}
                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Phương thức thanh toán
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="form-select flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                      >
                        <option>Tiền mặt</option>
                        <option>Chuyển khoản</option>
                        <option>Thẻ</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Phương thức giao hàng
                      </label>
                      <select
                        value={deliveryMethod}
                        onChange={(e) => setDeliveryMethod(e.target.value)}
                        className="form-select flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-gray-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-primary/50 border-gray-200 dark:border-gray-700 bg-background-light dark:bg-black/20 h-11 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 text-base font-normal mt-1"
                      >
                        <option>Giao hàng tận nơi</option>
                        <option>Lấy tại cửa hàng</option>
                      </select>
                    </div>
                  </div>

                  {/* Order Summary */}
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                    <div className="space-y-2 mb-6">
                      <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                        <span>Tạm tính</span>
                        <span>{formatCurrency(calculateSubtotal())}</span>
                      </div>
                      <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                        <span>Phí giao hàng</span>
                        <span>{formatCurrency(calculateShipping())}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-white">
                        <span>Tổng cộng</span>
                        <span>{formatCurrency(calculateTotal())}</span>
                      </div>
                    </div>

                    <button
                      onClick={handleCreateOrder}
                      disabled={loading || cart.length === 0}
                      className="flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg h-12 px-4 bg-primary text-black text-base font-bold leading-normal tracking-wide hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined">
                        {loading ? "hourglass_empty" : "add_shopping_cart"}
                      </span>
                      <span className="truncate">
                        {loading ? "Đang tạo..." : "Tạo Đơn Hàng"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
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

export default AdminCreateOrder;
