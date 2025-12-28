import React, { useState } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import AdminHeader from '../../components/AdminHeader';
import { useFadeIn } from '../../hooks/useGsapAnimation';

const AdminSettings = () => {
  const [activeSection, setActiveSection] = useState('store-info');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [showClosedNotice, setShowClosedNotice] = useState(false);
  const contentRef = useFadeIn(0.6);

  // Form states
  const [storeInfo, setStoreInfo] = useState({
    name: 'The Coffee House',
    address: '123 Đường ABC, Phường X, Quận Y, TP.HCM',
    phone: '0987 654 321',
    email: 'contact@thecoffeehouse.vn'
  });

  const [businessHours, setBusinessHours] = useState({
    weekdays: { open: '08:00', close: '22:00' },
    weekend: { open: '09:00', close: '23:00' }
  });

  // Payment states
  const [paymentMethods, setPaymentMethods] = useState([
    { id: 'cod', name: 'Thanh toán khi nhận hàng (COD)', description: 'Cho phép khách hàng thanh toán bằng tiền mặt khi giao hàng.', icon: 'payments', enabled: true },
    { id: 'stripe', name: 'Thẻ Tín dụng/Ghi nợ (Stripe)', description: 'Chấp nhận thanh toán qua Visa, Mastercard, AMEX.', icon: 'credit_card', enabled: true },
    { id: 'momo', name: 'Ví điện tử MoMo', description: 'Thanh toán nhanh chóng và tiện lợi qua ứng dụng MoMo.', icon: 'account_balance_wallet', enabled: true },
    { id: 'bank_transfer', name: 'Chuyển khoản ngân hàng', description: 'Hướng dẫn khách hàng chuyển khoản trực tiếp.', icon: 'account_balance', enabled: false }
  ]);

  const [gatewaySettings, setGatewaySettings] = useState({
    stripeApiKey: '',
    momoAccessKey: '',
    testMode: false
  });

  const [transactionOptions, setTransactionOptions] = useState({
    currency: 'VND',
    taxRate: 10,
    showTaxIncluded: true
  });

  // Shipping states
  const [shippingMethods, setShippingMethods] = useState([
    { id: 'standard', name: 'Giao hàng tiêu chuẩn', description: 'Giao trong vòng 2-3 ngày làm việc.', icon: 'local_shipping', enabled: true },
    { id: 'express', name: 'Giao hàng nhanh', description: 'Giao trong vòng 2 giờ trong nội thành.', icon: 'rocket_launch', enabled: true },
    { id: 'pickup', name: 'Lấy tại cửa hàng', description: 'Khách hàng đến cửa hàng để nhận sản phẩm.', icon: 'store', enabled: false }
  ]);

  const [shippingSettings, setShippingSettings] = useState({
    basis: 'weight',
    weightUnit: 'kg',
    freeShippingEnabled: true,
    freeShippingThreshold: 500000
  });

  // Notification states
  const [notificationTypes, setNotificationTypes] = useState([
    { id: 'new_order', name: 'Đơn hàng mới', description: 'Thông báo ngay khi có khách đặt hàng', email: true, inApp: true },
    { id: 'status_update', name: 'Cập nhật trạng thái', description: 'Thay đổi về quy trình giao hàng, thanh toán', email: true, inApp: false },
    { id: 'system', name: 'Thông báo hệ thống', description: 'Bảo trì, cập nhật tính năng, cảnh báo lỗi', email: true, inApp: true },
    { id: 'promotion', name: 'Khuyến mãi & Ưu đãi', description: 'Các chiến dịch marketing, mã giảm giá', email: false, inApp: true }
  ]);

  const [senderConfig, setSenderConfig] = useState({
    name: 'The Coffee House',
    email: 'noreply@thecoffeehouse.vn'
  });

  const [notificationTemplates] = useState([
    { id: 'order_confirmation', name: 'Xác nhận đơn hàng', description: 'Gửi khách hàng: Đơn hàng #{{order_id}} đã được xác nhận thành công.', icon: 'shopping_bag', color: 'blue' },
    { id: 'shipping', name: 'Đang giao hàng', description: 'Gửi khách hàng: Tài xế đang trên đường giao đơn hàng #{{order_id}} đến bạn.', icon: 'local_shipping', color: 'orange' },
    { id: 'delivered', name: 'Giao hàng thành công', description: 'Gửi khách hàng: Cảm ơn bạn đã đặt hàng tại The Coffee House.', icon: 'check_circle', color: 'green' },
    { id: 'reset_password', name: 'Quên mật khẩu', description: 'Gửi khách hàng: Mã xác thực đặt lại mật khẩu của bạn là {{otp_code}}.', icon: 'lock_reset', color: 'purple' }
  ]);

  const toggleNotificationType = (id, channel) => {
    setNotificationTypes(notificationTypes.map(type =>
      type.id === id ? { ...type, [channel]: !type[channel] } : type
    ));
  };

  const togglePaymentMethod = (id) => {
    setPaymentMethods(paymentMethods.map(method =>
      method.id === id ? { ...method, enabled: !method.enabled } : method
    ));
  };

  const toggleShippingMethod = (id) => {
    setShippingMethods(shippingMethods.map(method =>
      method.id === id ? { ...method, enabled: !method.enabled } : method
    ));
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />
      
      <div className="flex flex-1 flex-col">
        <AdminHeader />
        
        <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10 bg-background-light">
          <div ref={contentRef} className="mx-auto max-w-7xl">
            {/* Header */}
            <header className="flex flex-col md:flex-row flex-wrap justify-between items-start gap-4 mb-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[#0e1b13] text-4xl font-black leading-tight tracking-[-0.033em]">
                  Cài Đặt
                </h1>
                <p className="text-[#4e976b] text-base font-normal leading-normal">
                  Quản lý các thiết lập chung cho website của bạn.
                </p>
              </div>
              <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-green-400">
                <span className="truncate">Lưu thay đổi</span>
              </button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Settings Navigation Sidebar */}
              <aside className="lg:col-span-1">
                <nav className="flex flex-col gap-1">
                  {[
                    { id: 'store-info', label: 'Thông tin cửa hàng', icon: 'storefront' },
                    { id: 'payment', label: 'Thanh toán', icon: 'credit_card' },
                    { id: 'shipping', label: 'Giao hàng', icon: 'local_shipping' },
                    { id: 'notifications', label: 'Thông báo', icon: 'notifications' }
                  ].map((section) => (
                    <a
                      key={section.id}
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveSection(section.id);
                      }}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg ${
                        activeSection === section.id
                          ? 'bg-primary/20 text-[#0e1b13]'
                          : 'hover:bg-gray-200/50 text-[#0e1b13]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">{section.icon}</span>
                      <span className="text-sm font-medium">{section.label}</span>
                    </a>
                  ))}
                </nav>
              </aside>

              {/* Main Content Area */}
              <div className="lg:col-span-3 space-y-8">
                {/* Store Information Section */}
                {activeSection === 'store-info' && (
                  <>
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Thông tin cửa hàng
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Cập nhật thông tin chi tiết và logo của cửa hàng.
                      </p>

                      <div className="space-y-6">
                        {/* Logo and Store Name */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="md:col-span-1">
                            <label className="block text-sm font-medium text-[#0e1b13] mb-1.5">
                              Logo
                            </label>
                            <div className="flex items-center gap-4">
                              <div
                                className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-16"
                                style={{
                                  backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAKjTyOY-b3klkBnLBJUfDLivplAFZlSIvdMtCUGN-7ngwtx5Mz5gkYOhh0Z_lVgpHnldIH74M3M1snboIG3lloQ-X_gwZlrXrpwPOMlqDVBc-WGCACmGPw0_e_qJVK8exL3UjiuK-42Js5IEPtdAHydcXaG_vsULv79_oWMrjscm3EEhBY1lVrYmxRus9X9TqvyRMFx-euq_NamZAQLHO_dOPV2KV5QqPzgF2lQfA1WSxYog-e1izPOkMmONTBcnOHlXdHTJWQZg0t")'
                                }}
                              />
                              <button className="text-sm font-medium text-primary hover:underline">
                                Thay đổi
                              </button>
                            </div>
                          </div>
                          <div className="md:col-span-2">
                            <label
                              htmlFor="store-name"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Tên cửa hàng
                            </label>
                            <input
                              id="store-name"
                              type="text"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={storeInfo.name}
                              onChange={(e) =>
                                setStoreInfo({ ...storeInfo, name: e.target.value })
                              }
                            />
                          </div>
                        </div>

                        {/* Address */}
                        <div>
                          <label
                            htmlFor="store-address"
                            className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                          >
                            Địa chỉ
                          </label>
                          <input
                            id="store-address"
                            type="text"
                            className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                            value={storeInfo.address}
                            onChange={(e) =>
                              setStoreInfo({ ...storeInfo, address: e.target.value })
                            }
                          />
                        </div>

                        {/* Phone and Email */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label
                              htmlFor="store-phone"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Số điện thoại
                            </label>
                            <input
                              id="store-phone"
                              type="tel"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={storeInfo.phone}
                              onChange={(e) =>
                                setStoreInfo({ ...storeInfo, phone: e.target.value })
                              }
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="store-email"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Email liên hệ
                            </label>
                            <input
                              id="store-email"
                              type="email"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={storeInfo.email}
                              onChange={(e) =>
                                setStoreInfo({ ...storeInfo, email: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Maintenance Mode */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                            Chế độ bảo trì
                          </h3>
                          <p className="text-sm text-[#4e976b]">
                            Tạm thời đóng cửa website để bảo trì hoặc cập nhật.
                          </p>
                        </div>
                        <label
                          htmlFor="maintenance-toggle"
                          className="relative inline-flex items-center cursor-pointer"
                        >
                          <input
                            id="maintenance-toggle"
                            type="checkbox"
                            className="sr-only peer"
                            checked={maintenanceMode}
                            onChange={(e) => setMaintenanceMode(e.target.checked)}
                          />
                          <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>
                    </div>

                    {/* Business Hours */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">Giờ mở cửa</h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Thiết lập thời gian hoạt động của cửa hàng.
                      </p>

                      <div className="space-y-4">
                        {/* Weekdays */}
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm">Thứ Hai - Thứ Sáu</p>
                          <div className="flex items-center gap-2 text-sm">
                            <input
                              type="text"
                              className="w-20 text-center rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary p-2"
                              value={businessHours.weekdays.open}
                              onChange={(e) =>
                                setBusinessHours({
                                  ...businessHours,
                                  weekdays: { ...businessHours.weekdays, open: e.target.value }
                                })
                              }
                            />
                            <span>-</span>
                            <input
                              type="text"
                              className="w-20 text-center rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary p-2"
                              value={businessHours.weekdays.close}
                              onChange={(e) =>
                                setBusinessHours({
                                  ...businessHours,
                                  weekdays: { ...businessHours.weekdays, close: e.target.value }
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* Weekend */}
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm">Thứ Bảy - Chủ Nhật</p>
                          <div className="flex items-center gap-2 text-sm">
                            <input
                              type="text"
                              className="w-20 text-center rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary p-2"
                              value={businessHours.weekend.open}
                              onChange={(e) =>
                                setBusinessHours({
                                  ...businessHours,
                                  weekend: { ...businessHours.weekend, open: e.target.value }
                                })
                              }
                            />
                            <span>-</span>
                            <input
                              type="text"
                              className="w-20 text-center rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary p-2"
                              value={businessHours.weekend.close}
                              onChange={(e) =>
                                setBusinessHours({
                                  ...businessHours,
                                  weekend: { ...businessHours.weekend, close: e.target.value }
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* Closed Notice Checkbox */}
                        <div className="pt-2">
                          <label className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300 text-primary focus:ring-primary bg-transparent"
                              checked={showClosedNotice}
                              onChange={(e) => setShowClosedNotice(e.target.checked)}
                            />
                            Hiển thị thông báo "Đóng cửa" ngoài giờ hoạt động.
                          </label>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Payment Section */}
                {activeSection === 'payment' && (
                  <>
                    {/* Payment Methods */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                            Phương thức thanh toán
                          </h3>
                          <p className="text-sm text-[#4e976b]">
                            Quản lý các phương thức thanh toán có sẵn cho khách hàng.
                          </p>
                        </div>
                        <button className="flex mt-4 sm:mt-0 min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-green-400">
                          <span className="material-symbols-outlined mr-2 text-xl">add_circle</span>
                          <span className="truncate">Thêm phương thức</span>
                        </button>
                      </div>

                      <div className="space-y-4">
                        {paymentMethods.map((method) => (
                          <div
                            key={method.id}
                            className={`flex items-center justify-between p-4 rounded-lg bg-gray-100/50 border border-gray-200/80 ${
                              !method.enabled ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span className="material-symbols-outlined text-gray-500">
                                {method.icon}
                              </span>
                              <div className="flex flex-col">
                                <p className="font-medium text-[#0e1b13]">{method.name}</p>
                                <p className="text-xs text-gray-500">{method.description}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <button className="text-sm font-medium text-primary hover:underline">
                                Chỉnh sửa
                              </button>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  className="sr-only peer"
                                  checked={method.enabled}
                                  onChange={() => togglePaymentMethod(method.id)}
                                />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment Gateway Settings */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Cài đặt Cổng thanh toán
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Kết nối với các cổng thanh toán bên thứ ba để xử lý giao dịch.
                      </p>

                      <div className="space-y-6">
                        <div>
                          <label
                            htmlFor="stripe-api-key"
                            className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                          >
                            Stripe API Key
                          </label>
                          <input
                            id="stripe-api-key"
                            type="text"
                            className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                            placeholder="sk_test_..."
                            value={gatewaySettings.stripeApiKey}
                            onChange={(e) =>
                              setGatewaySettings({ ...gatewaySettings, stripeApiKey: e.target.value })
                            }
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="momo-access-key"
                            className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                          >
                            MoMo Access Key
                          </label>
                          <input
                            id="momo-access-key"
                            type="text"
                            className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                            placeholder="Nhập Access Key của bạn"
                            value={gatewaySettings.momoAccessKey}
                            onChange={(e) =>
                              setGatewaySettings({ ...gatewaySettings, momoAccessKey: e.target.value })
                            }
                          />
                        </div>

                        <div className="flex items-start gap-3 pt-2">
                          <input
                            id="test-mode"
                            type="checkbox"
                            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary bg-transparent"
                            checked={gatewaySettings.testMode}
                            onChange={(e) =>
                              setGatewaySettings({ ...gatewaySettings, testMode: e.target.checked })
                            }
                          />
                          <div>
                            <label
                              htmlFor="test-mode"
                              className="block text-sm font-medium text-[#0e1b13]"
                            >
                              Bật chế độ thử nghiệm
                            </label>
                            <p className="text-xs text-gray-500">
                              Sử dụng môi trường sandbox để kiểm tra giao dịch mà không xử lý thanh toán thật.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Transaction Options */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Tùy chọn giao dịch
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Cấu hình các tùy chọn liên quan đến tiền tệ và thuế.
                      </p>

                      <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label
                              htmlFor="currency"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Loại tiền tệ
                            </label>
                            <select
                              id="currency"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={transactionOptions.currency}
                              onChange={(e) =>
                                setTransactionOptions({ ...transactionOptions, currency: e.target.value })
                              }
                            >
                              <option value="VND">Việt Nam Đồng (VND)</option>
                              <option value="USD">Đô la Mỹ (USD)</option>
                              <option value="EUR">Euro (EUR)</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="tax-rate"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Thuế suất mặc định (%)
                            </label>
                            <input
                              id="tax-rate"
                              type="number"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={transactionOptions.taxRate}
                              onChange={(e) =>
                                setTransactionOptions({ ...transactionOptions, taxRate: parseInt(e.target.value) })
                              }
                            />
                          </div>
                        </div>

                        <div className="pt-2">
                          <label className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300 text-primary focus:ring-primary bg-transparent"
                              checked={transactionOptions.showTaxIncluded}
                              onChange={(e) =>
                                setTransactionOptions({ ...transactionOptions, showTaxIncluded: e.target.checked })
                              }
                            />
                            Hiển thị giá đã bao gồm thuế cho khách hàng.
                          </label>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Shipping Section */}
                {activeSection === 'shipping' && (
                  <>
                    {/* Shipping Methods */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                            Phương thức giao hàng
                          </h3>
                          <p className="text-sm text-[#4e976b]">
                            Quản lý các phương thức giao hàng có sẵn cho khách hàng.
                          </p>
                        </div>
                        <button className="flex mt-4 sm:mt-0 min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-green-400">
                          <span className="material-symbols-outlined mr-2 text-xl">add_circle</span>
                          <span className="truncate">Thêm phương thức</span>
                        </button>
                      </div>

                      <div className="space-y-4">
                        {shippingMethods.map((method) => (
                          <div
                            key={method.id}
                            className={`flex items-center justify-between p-4 rounded-lg bg-gray-100/50 border border-gray-200/80 ${
                              !method.enabled ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span className="material-symbols-outlined text-gray-500">
                                {method.icon}
                              </span>
                              <div className="flex flex-col">
                                <p className="font-medium text-[#0e1b13]">{method.name}</p>
                                <p className="text-xs text-gray-500">{method.description}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <button className="text-sm font-medium text-primary hover:underline">
                                Chỉnh sửa
                              </button>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  className="sr-only peer"
                                  checked={method.enabled}
                                  onChange={() => toggleShippingMethod(method.id)}
                                />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Shipping Zones */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Khu vực giao hàng
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Thiết lập các khu vực bạn giao hàng đến và phí vận chuyển tương ứng.
                      </p>

                      <div className="space-y-4">
                        <div className="p-4 rounded-lg border border-gray-200/80">
                          <h4 className="font-medium text-[#0e1b13]">Việt Nam</h4>
                          <p className="text-xs text-gray-500 mb-3">
                            Áp dụng cho tất cả các tỉnh/thành phố.
                          </p>
                          <button className="text-sm font-medium text-primary hover:underline">
                            Chỉnh sửa khu vực
                          </button>
                        </div>

                        <button className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-3 text-sm font-medium text-gray-500 hover:border-primary hover:text-primary transition-colors">
                          <span className="material-symbols-outlined text-xl">add_location_alt</span>
                          <span>Thêm khu vực giao hàng</span>
                        </button>
                      </div>
                    </div>

                    {/* Shipping Fee Settings */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Cài đặt phí vận chuyển
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Cấu hình cách tính phí vận chuyển dựa trên trọng lượng hoặc giá trị đơn hàng.
                      </p>

                      <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label
                              htmlFor="shipping-basis"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Tính phí dựa trên
                            </label>
                            <select
                              id="shipping-basis"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={shippingSettings.basis}
                              onChange={(e) =>
                                setShippingSettings({ ...shippingSettings, basis: e.target.value })
                              }
                            >
                              <option value="value">Giá trị đơn hàng</option>
                              <option value="weight">Trọng lượng đơn hàng</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="default-weight"
                              className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                            >
                              Đơn vị trọng lượng
                            </label>
                            <select
                              id="default-weight"
                              className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                              value={shippingSettings.weightUnit}
                              onChange={(e) =>
                                setShippingSettings({ ...shippingSettings, weightUnit: e.target.value })
                              }
                            >
                              <option value="g">Gram (g)</option>
                              <option value="kg">Kilogram (kg)</option>
                            </select>
                          </div>
                        </div>

                        <div className="pt-2">
                          <label className="flex items-center gap-2 text-sm font-medium text-[#0e1b13]">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300 text-primary focus:ring-primary bg-transparent"
                              checked={shippingSettings.freeShippingEnabled}
                              onChange={(e) =>
                                setShippingSettings({
                                  ...shippingSettings,
                                  freeShippingEnabled: e.target.checked
                                })
                              }
                            />
                            Bật miễn phí vận chuyển
                          </label>
                          <p className="text-xs text-gray-500 ml-6">
                            Áp dụng cho các đơn hàng trên một giá trị nhất định.
                          </p>

                          {shippingSettings.freeShippingEnabled && (
                            <div className="mt-3 ml-6">
                              <label
                                htmlFor="free-shipping-threshold"
                                className="block text-sm font-medium text-[#0e1b13] mb-1.5"
                              >
                                Giá trị đơn hàng tối thiểu để miễn phí vận chuyển (VND)
                              </label>
                              <input
                                id="free-shipping-threshold"
                                type="number"
                                className="w-full md:w-1/2 rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                                value={shippingSettings.freeShippingThreshold}
                                onChange={(e) =>
                                  setShippingSettings({
                                    ...shippingSettings,
                                    freeShippingThreshold: parseInt(e.target.value)
                                  })
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Notifications Section */}
                {activeSection === 'notifications' && (
                  <>
                    {/* Notification Types Configuration */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Cấu hình loại thông báo
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Lựa chọn các sự kiện bạn muốn nhận thông báo và kênh gửi phù hợp.
                      </p>

                      <div className="space-y-1">
                        {/* Table Header */}
                        <div className="grid grid-cols-12 gap-4 pb-2 border-b border-gray-100 text-xs uppercase tracking-wider font-semibold text-gray-500 mb-2 px-2">
                          <div className="col-span-6">Loại sự kiện</div>
                          <div className="col-span-3 text-center">Email</div>
                          <div className="col-span-3 text-center">Trong ứng dụng</div>
                        </div>

                        {/* Notification Type Rows */}
                        {notificationTypes.map((type) => (
                          <div
                            key={type.id}
                            className="grid grid-cols-12 gap-4 items-center p-2 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="col-span-6">
                              <p className="text-sm font-bold text-[#0e1b13]">{type.name}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{type.description}</p>
                            </div>
                            <div className="col-span-3 flex justify-center">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  className="sr-only peer"
                                  checked={type.email}
                                  onChange={() => toggleNotificationType(type.id, 'email')}
                                />
                                <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                            <div className="col-span-3 flex justify-center">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  className="sr-only peer"
                                  checked={type.inApp}
                                  onChange={() => toggleNotificationType(type.id, 'inApp')}
                                />
                                <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Sender Configuration */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                        Cấu hình người gửi
                      </h3>
                      <p className="text-sm text-[#4e976b] mb-6">
                        Thông tin này sẽ hiển thị khi khách hàng nhận được email từ hệ thống.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-[#0e1b13] mb-1.5">
                            Tên người gửi
                          </label>
                          <input
                            type="text"
                            className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                            value={senderConfig.name}
                            onChange={(e) =>
                              setSenderConfig({ ...senderConfig, name: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[#0e1b13] mb-1.5">
                            Email gửi đi (No-reply)
                          </label>
                          <input
                            type="email"
                            className="w-full rounded-md border-gray-300 bg-white text-[#0e1b13] focus:ring-primary focus:border-primary"
                            value={senderConfig.email}
                            onChange={(e) =>
                              setSenderConfig({ ...senderConfig, email: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Notification Templates */}
                    <div className="rounded-xl border border-gray-200/80 bg-white p-6">
                      <div className="flex justify-between items-start md:items-center mb-6 flex-col md:flex-row gap-4">
                        <div>
                          <h3 className="text-lg font-bold text-[#0e1b13] mb-1">
                            Mẫu thông báo
                          </h3>
                          <p className="text-sm text-[#4e976b]">
                            Tùy chỉnh nội dung tin nhắn và email gửi tự động.
                          </p>
                        </div>
                        <button className="text-sm text-primary font-bold hover:underline flex items-center gap-1">
                          <span className="material-symbols-outlined text-lg">add</span>
                          Thêm mẫu mới
                        </button>
                      </div>

                      <div className="space-y-3">
                        {notificationTemplates.map((template) => (
                          <div
                            key={template.id}
                            className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors group"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                                  template.color === 'blue' ? 'bg-blue-100 text-blue-600' :
                                  template.color === 'orange' ? 'bg-orange-100 text-orange-600' :
                                  template.color === 'green' ? 'bg-green-100 text-green-600' :
                                  'bg-purple-100 text-purple-600'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xl">
                                  {template.icon}
                                </span>
                              </div>
                              <div>
                                <p className="text-sm font-bold text-[#0e1b13] group-hover:text-primary transition-colors">
                                  {template.name}
                                </p>
                                <p className="text-xs text-gray-500 line-clamp-1">
                                  {template.description}
                                </p>
                              </div>
                            </div>
                            <button className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded hover:bg-white transition-colors shrink-0">
                              Chỉnh sửa
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Placeholder for future sections - removed since all sections are implemented */}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminSettings;
