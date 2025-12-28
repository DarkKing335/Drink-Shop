import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import AdminHeader from '../../components/AdminHeader';
import { orderApi } from '../../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    recentOrders: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await orderApi.getDashboardStats();
      
      if (response.success) {
        setStats(response.data);
      } else {
        setError('Không thể tải dữ liệu thống kê');
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError('Lỗi khi tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-1 flex-col">
          <AdminHeader />
          <main className="flex-grow p-4 md:p-6 flex items-center justify-center">
            <div className="text-center">
              <span className="material-symbols-outlined text-6xl text-primary animate-spin">refresh</span>
              <p className="mt-4 text-gray-600">Đang tải dữ liệu...</p>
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
          <main className="flex-grow p-4 md:p-6 flex items-center justify-center">
            <div className="text-center text-red-600">
              <span className="material-symbols-outlined text-6xl mb-4">error</span>
              <p>{error}</p>
              <button 
                onClick={fetchDashboardStats} 
                className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-opacity-90"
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
        
        <main className="flex-grow p-4 md:p-6">
          <div className="max-w-7xl mx-auto space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total Revenue */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Doanh thu</span>
                <span className="material-symbols-outlined text-primary">
                  payments
                </span>
              </div>
              <p className="text-2xl font-bold text-[#0e1b13]">
                {formatCurrency(stats.totalRevenue)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Tổng doanh thu</p>
            </div>

            {/* Total Orders */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Đơn hàng</span>
                <span className="material-symbols-outlined text-primary">
                  shopping_cart
                </span>
              </div>
              <p className="text-2xl font-bold text-[#0e1b13]">{stats.totalOrders}</p>
              <p className="text-xs text-gray-500 mt-1">Tổng đơn hàng</p>
            </div>

            {/* Total Products */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Sản phẩm</span>
                <span className="material-symbols-outlined text-primary">
                  inventory_2
                </span>
              </div>
              <p className="text-2xl font-bold text-[#0e1b13]">{stats.totalProducts}</p>
              <p className="text-xs text-gray-500 mt-1">Đang kinh doanh</p>
            </div>

            {/* Total Customers */}
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Khách hàng</span>
                <span className="material-symbols-outlined text-primary">
                  group
                </span>
              </div>
              <p className="text-2xl font-bold text-[#0e1b13]">{stats.totalUsers}</p>
              <p className="text-xs text-gray-500 mt-1">Tổng khách hàng</p>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-bold text-[#0e1b13]">Đơn hàng gần đây</h2>
            </div>
            <div className="p-6">
              {stats.recentOrders && stats.recentOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left border-b">
                        <th className="pb-3 text-sm font-semibold text-gray-600">Mã đơn</th>
                        <th className="pb-3 text-sm font-semibold text-gray-600">Khách hàng</th>
                        <th className="pb-3 text-sm font-semibold text-gray-600">Tổng tiền</th>
                        <th className="pb-3 text-sm font-semibold text-gray-600">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((order) => (
                        <tr key={order._id} className="border-b last:border-0">
                          <td className="py-3 text-sm">{order.orderId}</td>
                          <td className="py-3 text-sm">{order.userId?.name || order.email}</td>
                          <td className="py-3 text-sm">{formatCurrency(order.total)}</td>
                          <td className="py-3">
                            <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                              order.status === 'completed' ? 'bg-green-100 text-green-800' :
                              order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                              order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <span className="material-symbols-outlined text-6xl mb-2">
                    receipt_long
                  </span>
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

export default AdminDashboard;
