import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi, assetUrl, adminApi } from '../services/api';
import createLogger from '../utils/logger';

const logger = createLogger('AdminHeader');

const AdminHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);
  const pollingIntervalRef = useRef(null);

  // Fetch pending orders as notifications
  const fetchPendingOrders = async () => {
    try {
      const response = await adminApi.getAllOrders({ 
        status: 'pending',
        limit: 10,
        page: 1 
      });
      
      if (response.success && response.data) {
        // Convert pending orders to notifications
        const orderNotifications = response.data.map(order => ({
          id: order._id,
          orderId: order.orderId,
          message: `Đơn hàng mới #${order.orderId}`,
          details: `${order.email} - ${order.total?.toLocaleString('vi-VN')}đ`,
          time: formatTime(order.createdAt),
          unread: true,
          type: 'order',
          data: order,
        }));
        
        setNotifications(orderNotifications);
        logger.info('Fetched pending orders:', orderNotifications.length);
      }
    } catch (error) {
      logger.error('Failed to fetch pending orders:', error);
    }
  };

  // Format time ago
  const formatTime = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    return `${diffDays} ngày trước`;
  };

  // Start polling for new orders
  useEffect(() => {
    // Check if user is staff (admin/manager/staff)
    const isStaff = user && ['Admin', 'Manager', 'Staff'].includes(user.role);
    
    if (isStaff) {
      // Fetch immediately
      fetchPendingOrders();
      
      // Poll every 30 seconds
      pollingIntervalRef.current = setInterval(() => {
        fetchPendingOrders();
      }, 30000); // 30 seconds

      logger.info('Started polling for pending orders');
    }

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        logger.info('Stopped polling for pending orders');
      }
    };
  }, [user]);

  // Refresh notifications when orders page is visited
  useEffect(() => {
    if (location.pathname.includes('/admin/orders')) {
      fetchPendingOrders();
    }
  }, [location.pathname]);

  // Listen for order status updates from AdminOrders
  useEffect(() => {
    const handleOrderUpdate = () => {
      logger.info('Order status updated, refreshing notifications');
      fetchPendingOrders();
    };

    window.addEventListener('orderStatusUpdated', handleOrderUpdate);
    return () => window.removeEventListener('orderStatusUpdated', handleOrderUpdate);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get page title based on current route
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/admin') return 'Dashboard';
    if (path.includes('/admin/products')) return 'Quản Lý Sản Phẩm';
    if (path.includes('/admin/orders')) return 'Quản Lý Đơn Hàng';
    if (path.includes('/admin/accounts')) return 'Quản Lý Tài Khoản';
    if (path.includes('/admin/customers')) return 'Quản Lý Khách Hàng';
    if (path.includes('/admin/discounts')) return 'Quản Lý Khuyến Mãi';
    if (path.includes('/admin/settings')) return 'Cài Đặt Hệ Thống';
    return 'Trang Quản Lý';
  };

  // Get user role display
  const getRoleDisplay = (role) => {
    const roleMap = {
      'Admin': '👑 Admin',
      'Manager': '💼 Manager',
      'Staff': '🔧 Staff',
    };
    return roleMap[role] || role;
  };

  const handleLogout = () => {
    setIsDropdownOpen(false);
    authApi.logout();
  };

  const handleProfileClick = () => {
    setIsDropdownOpen(false);
    navigate('/profile');
  };

  const handleBackToStore = () => {
    navigate('/');
  };

  const handleNotificationClick = (notification) => {
    if (notification.type === 'order') {
      setShowNotifications(false);
      navigate('/admin/orders', { 
        state: { highlightOrder: notification.orderId } 
      });
    }
  };

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="sticky top-0 z-10 flex h-[65px] items-center justify-between border-b border-primary/20 bg-background-light/80 backdrop-blur-sm px-4 md:px-6">
      {/* Page Title */}
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-gray-900">{getPageTitle()}</h1>
      </div>

      {/* Right Section: Actions + User */}
      <div className="flex items-center gap-3">
        {/* Back to Store Button */}
        <button
          onClick={handleBackToStore}
          className="hidden sm:flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-primary/10 rounded-lg transition-colors"
          title="Quay về cửa hàng"
        >
          <span className="material-symbols-outlined !text-lg">storefront</span>
          <span>Cửa hàng</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              fetchPendingOrders(); // Refresh on click
            }}
            className="relative rounded-full p-2 hover:bg-primary/20 transition-colors"
            title="Thông báo đơn hàng mới"
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-bold bg-red-500 text-white rounded-full animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Đơn Hàng Chờ Xử Lý</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors border-l-4 border-yellow-400"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-1">
                          <span className="material-symbols-outlined text-yellow-600">
                            shopping_bag
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900">{notif.message}</p>
                          <p className="text-sm text-gray-600 mt-0.5">{notif.details}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500">{notif.time}</span>
                            <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">
                              Chờ xử lý
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-gray-500">
                    <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">
                      check_circle
                    </span>
                    <p className="text-sm">Không có đơn hàng chờ xử lý</p>
                  </div>
                )}
              </div>
              {notifications.length > 0 && (
                <div className="px-4 py-2 border-t border-gray-200">
                  <button 
                    onClick={() => {
                      setShowNotifications(false);
                      navigate('/admin/orders', { state: { filter: 'pending' } });
                    }}
                    className="text-sm text-primary hover:underline font-medium"
                  >
                    Xem tất cả đơn hàng ({notifications.length})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Avatar & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 cursor-pointer hover:bg-primary/10 p-2 rounded-lg transition-colors"
          >
            <div className="h-9 w-9 rounded-full bg-primary/20 border-2 border-primary/30 overflow-hidden flex items-center justify-center">
              {user?.avatar ? (
                <img
                  src={assetUrl(user.avatar)}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextElementSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <span className={`material-symbols-outlined text-primary ${user?.avatar ? 'hidden' : ''}`}>
                person
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-gray-900">{user?.name || 'Admin'}</p>
              <p className="text-xs text-gray-500">{getRoleDisplay(user?.role)}</p>
            </div>
            <span className="material-symbols-outlined text-gray-600">expand_more</span>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
              {/* User Info */}
              <div className="px-4 py-3 border-b border-gray-200">
                <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 bg-primary/20 text-primary text-xs font-medium rounded">
                  {user?.role}
                </span>
              </div>

              {/* Menu Items */}
              <button
                onClick={handleProfileClick}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span className="material-symbols-outlined text-gray-600">person</span>
                <span className="text-sm font-medium">Hồ sơ cá nhân</span>
              </button>

              <button
                onClick={handleBackToStore}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span className="material-symbols-outlined text-gray-600">storefront</span>
                <span className="text-sm font-medium">Cửa hàng</span>
              </button>

              <div className="h-px bg-gray-200 my-2"></div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-red-600 hover:bg-red-50 transition-colors"
              >
                <span className="material-symbols-outlined">logout</span>
                <span className="text-sm font-medium">Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
