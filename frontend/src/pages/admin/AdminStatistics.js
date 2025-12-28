import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import AdminHeader from '../../components/AdminHeader';
import { orderApi, adminApi } from '../../services/api';
import createLogger from '../../utils/logger';

const logger = createLogger('AdminStatistics');

const AdminStatistics = () => {
  // State
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [promotions, setPromotions] = useState([]);

  // Fetch data
  const fetchStatistics = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch main stats
      const statsResponse = await orderApi.getDashboardStats();
      
      if (statsResponse.success) {
        setStats(statsResponse.data);
      }

      // Fetch active promotions count
      try {
        const promoResponse = await adminApi.getPromotions();
        const activePromos = (promoResponse.data || []).filter(p => {
          if (!p.active) return false;
          const now = new Date();
          const start = new Date(p.startDate);
          const end = new Date(p.endDate);
          return now >= start && now <= end;
        });
        setPromotions(activePromos);
      } catch (err) {
        logger.warn('Could not fetch promotions:', err);
      }

      logger.info('Statistics loaded successfully');
    } catch (err) {
      logger.error('Failed to fetch statistics:', err);
      setError('Không thể tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, [selectedPeriod]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  const periodOptions = [
    { id: 'all', label: 'Tất cả', icon: 'calendar_today' },
    { id: 'today', label: 'Hôm nay', icon: 'today' },
    { id: 'week', label: 'Tuần này', icon: 'date_range' },
    { id: 'month', label: 'Tháng này', icon: 'calendar_month' },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-1 flex-col">
          <AdminHeader />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-gray-600">Đang tải dữ liệu thống kê...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-1 flex-col">
          <AdminHeader />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <span className="material-symbols-outlined text-6xl text-red-500 mb-4">error</span>
              <p className="text-red-600 font-medium">{error}</p>
              <button
                onClick={fetchStatistics}
                className="mt-4 px-6 py-2 bg-primary text-[#0e1b13] rounded-lg hover:bg-primary/90 font-bold"
              >
                Thử lại
              </button>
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

        <main className="flex-1 p-6 lg:p-8 bg-background-light">
          <div className="mx-auto max-w-7xl">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
              <div>
                <h1 className="text-[#0e1b13] text-4xl font-black leading-tight tracking-tight">
                  Thống Kê & Báo Cáo
                </h1>
                <p className="text-gray-600 text-base mt-2">
                  Tổng quan hiệu suất kinh doanh của cửa hàng.
                </p>
              </div>
            </div>

            {/* Period Filter */}
            <div className="flex gap-2 mb-6 overflow-x-auto">
              {periodOptions.map((period) => (
                <button
                  key={period.id}
                  onClick={() => setSelectedPeriod(period.id)}
                  className={`flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 transition-colors ${
                    selectedPeriod === period.id
                      ? 'bg-primary text-[#0e1b13] font-bold'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">{period.icon}</span>
                  <span className="text-sm">{period.label}</span>
                </button>
              ))}
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              {/* Total Revenue */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600 font-medium">Tổng Doanh Thu</span>
                  <span className="material-symbols-outlined text-primary">payments</span>
                </div>
                <p className="text-2xl font-bold text-[#0e1b13] mb-1">
                  {formatCurrency(stats?.totalRevenue || 0)}
                </p>
                <p className="text-xs text-gray-500">Tất cả đơn hàng</p>
              </div>

              {/* Total Orders */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600 font-medium">Tổng Đơn Hàng</span>
                  <span className="material-symbols-outlined text-primary">shopping_cart</span>
                </div>
                <p className="text-2xl font-bold text-[#0e1b13] mb-1">
                  {stats?.totalOrders || 0}
                </p>
                <p className="text-xs text-gray-500">
                  <span className="text-yellow-600 font-medium">{stats?.pendingOrders || 0}</span> chờ xử lý
                </p>
              </div>

              {/* Total Products */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600 font-medium">Sản Phẩm</span>
                  <span className="material-symbols-outlined text-primary">inventory_2</span>
                </div>
                <p className="text-2xl font-bold text-[#0e1b13] mb-1">
                  {stats?.totalProducts || 0}
                </p>
                <p className="text-xs text-gray-500">Đang kinh doanh</p>
              </div>

              {/* Total Users */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600 font-medium">Khách Hàng</span>
                  <span className="material-symbols-outlined text-primary">group</span>
                </div>
                <p className="text-2xl font-bold text-[#0e1b13] mb-1">
                  {stats?.totalUsers || 0}
                </p>
                <p className="text-xs text-gray-500">Tổng khách hàng</p>
              </div>

              {/* Active Discounts */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-600 font-medium">Mã Giảm Giá</span>
                  <span className="material-symbols-outlined text-primary">confirmation_number</span>
                </div>
                <p className="text-2xl font-bold text-[#0e1b13] mb-1">
                  {promotions.length}
                </p>
                <p className="text-xs text-gray-500">Đang hoạt động</p>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Order Status Breakdown */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-[#0e1b13] mb-4">
                  Trạng Thái Đơn Hàng
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Chờ xử lý</span>
                      <span className="font-bold">{stats?.pendingOrders || 0}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-yellow-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${stats?.totalOrders ? (stats.pendingOrders / stats.totalOrders * 100) : 0}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Đã xử lý</span>
                      <span className="font-bold">
                        {(stats?.totalOrders || 0) - (stats?.pendingOrders || 0)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${stats?.totalOrders ? ((stats.totalOrders - stats.pendingOrders) / stats.totalOrders * 100) : 0}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Tỷ lệ xử lý</span>
                      <span className="text-lg font-bold text-primary">
                        {stats?.totalOrders ? Math.round(((stats.totalOrders - stats.pendingOrders) / stats.totalOrders * 100)) : 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Revenue Metrics */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-[#0e1b13] mb-4">
                  Phân Tích Doanh Thu
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Doanh thu trung bình/đơn</span>
                      <span className="font-bold">
                        {formatCurrency(stats?.totalOrders ? stats.totalRevenue / stats.totalOrders : 0)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: '75%' }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Tổng số đơn</span>
                      <span className="font-bold">{stats?.totalOrders || 0}</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Tổng doanh thu</span>
                      <span className="font-bold text-primary">
                        {formatCurrency(stats?.totalRevenue || 0)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-green-600">
                          {stats?.totalOrders ? Math.round((stats.totalOrders - stats.pendingOrders) / stats.totalOrders * 100) : 0}%
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Hoàn thành</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-yellow-600">
                          {stats?.totalOrders ? Math.round(stats.pendingOrders / stats.totalOrders * 100) : 0}%
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Đang xử lý</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Orders Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-bold text-[#0e1b13]">Đơn Hàng Gần Đây</h3>
              </div>
              <div className="p-6">
                {stats?.recentOrders && stats.recentOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left border-b">
                          <th className="pb-3 text-sm font-semibold text-gray-600">Mã đơn</th>
                          <th className="pb-3 text-sm font-semibold text-gray-600">Khách hàng</th>
                          <th className="pb-3 text-sm font-semibold text-gray-600">Tổng tiền</th>
                          <th className="pb-3 text-sm font-semibold text-gray-600">Trạng thái</th>
                          <th className="pb-3 text-sm font-semibold text-gray-600">Ngày đặt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.recentOrders.map((order) => (
                          <tr key={order._id} className="border-b last:border-0">
                            <td className="py-3 text-sm font-medium">{order.orderId}</td>
                            <td className="py-3 text-sm">{order.userId?.name || order.email}</td>
                            <td className="py-3 text-sm">{formatCurrency(order.total)}</td>
                            <td className="py-3">
                              <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                                order.status === 'completed' ? 'bg-green-100 text-green-800' :
                                order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                                order.status === 'shipping' ? 'bg-purple-100 text-purple-800' :
                                order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3 text-sm text-gray-600">
                              {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    <span className="material-symbols-outlined text-6xl mb-2">receipt_long</span>
                    <p>Chưa có đơn hàng nào</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminStatistics;
