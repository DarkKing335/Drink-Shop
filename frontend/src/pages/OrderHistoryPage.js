import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/Toast';
import { useFadeIn, useStaggerAnimation } from '../hooks/useGsapAnimation';
import { orderApi } from '../services/api';
import createLogger from '../utils/logger';

const logger = createLogger('OrderHistoryPage');

const OrderHistoryPage = () => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [allOrders, setAllOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const ITEMS_PER_PAGE = 5;
  
  // Animation refs
  const contentRef = useFadeIn(0.6);
  const tableRef = useStaggerAnimation(0.05, 0.3);

  // Fetch orders from backend
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await orderApi.getOrders();
        
        if (response.success && response.data) {
          // Transform backend orders to match frontend format
          const transformedOrders = response.data.map(order => ({
            id: order.orderId || order._id,
            date: new Date(order.createdAt).toLocaleDateString('vi-VN'),
            total: `${Number(order.total).toLocaleString('vi-VN')}đ`,
            status: order.status,
            statusText: getStatusText(order.status),
            statusColor: getStatusColor(order.status),
            _fullData: order, // Keep full order data for details view
          }));
          
          setAllOrders(transformedOrders);
          logger.info('Orders fetched:', transformedOrders.length);
        }
      } catch (error) {
        logger.error('Failed to fetch orders:', error);
        setToastMessage('Không thể tải lịch sử đơn hàng');
        setToastType('error');
        setShowToast(true);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // Helper function to get Vietnamese status text
  const getStatusText = (status) => {
    const statusMap = {
      pending: 'Chờ xử lý',
      confirmed: 'Đã xác nhận',
      processing: 'Đang xử lý',
      shipping: 'Đang giao',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    return statusMap[status] || status;
  };

  // Helper function to get status color
  const getStatusColor = (status) => {
    const colorMap = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      processing: 'bg-orange-100 text-orange-800',
      shipping: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800';
  };

  // Filter orders based on active filter
  const filteredOrders = activeFilter === 'all' 
    ? allOrders 
    : allOrders.filter(order => order.status === activeFilter);

  // Pagination logic
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentOrders = filteredOrders.slice(startIndex, endIndex);

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    
    if (totalPages <= maxPagesToShow) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show current page with 2 pages before and after
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, currentPage + 2);
      
      // Adjust if near the start
      if (currentPage <= 3) {
        endPage = Math.min(5, totalPages);
      }
      
      // Adjust if near the end
      if (currentPage >= totalPages - 2) {
        startPage = Math.max(1, totalPages - 4);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  };

  // Reset to page 1 when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter]);

  const handleViewDetails = (orderId, e) => {
    e?.stopPropagation();
    navigate(`/orders/${orderId}`);
    logger.info('Navigating to order:', orderId);
  };
  
  const handleReorder = (orderId, e) => {
    e.stopPropagation();
    setToastMessage('Đã thêm sản phẩm vào giỏ hàng!');
    setToastType('success');
    setShowToast(true);
    logger.info('Reorder:', orderId);
  };
  
  const handleCancelOrder = async (orderId, e) => {
    e.stopPropagation();
    
    if (window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) {
      try {
        setCancellingOrderId(orderId);
        const response = await orderApi.cancelOrder(orderId);
        
        if (response.success) {
          // Update order status in local state
          setAllOrders(prevOrders =>
            prevOrders.map(order =>
              order.id === orderId
                ? {
                    ...order,
                    status: 'cancelled',
                    statusText: getStatusText('cancelled'),
                    statusColor: getStatusColor('cancelled'),
                  }
                : order
            )
          );
          
          setToastMessage('Đơn hàng đã được hủy thành công!');
          setToastType('success');
          setShowToast(true);
          logger.info('Order cancelled:', orderId);
        } else {
          throw new Error(response.message || 'Không thể hủy đơn hàng');
        }
      } catch (error) {
        logger.error('Cancel order failed:', error);
        setToastMessage(error.response?.data?.message || 'Không thể hủy đơn hàng. Vui lòng thử lại.');
        setToastType('error');
        setShowToast(true);
      } finally {
        setCancellingOrderId(null);
      }
    }
  };

  return (
    <main className="flex-grow">
      <div ref={contentRef} className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-20 xl:px-40 py-8 max-w-5xl">
        {/* Page Header */}
        <div className="flex flex-wrap justify-between gap-4 mb-6">
          <div className="flex min-w-72 flex-col gap-3">
            <h1 className="text-slate-900 text-4xl font-black leading-tight tracking-[-0.033em]">
              Lịch Sử Đơn Hàng Của Bạn
            </h1>
            <p className="text-slate-600 text-base font-normal leading-normal">
              Theo dõi và quản lý tất cả các đơn hàng đã đặt của bạn tại đây.
            </p>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setActiveFilter('all')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-bold transition-colors ${
              activeFilter === 'all'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Tất cả
          </button>
          <button
            onClick={() => setActiveFilter('pending')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'pending'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Chờ xử lý
          </button>
          <button
            onClick={() => setActiveFilter('confirmed')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'confirmed'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Đã xác nhận
          </button>
          <button
            onClick={() => setActiveFilter('processing')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'processing'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Đang xử lý
          </button>
          <button
            onClick={() => setActiveFilter('shipping')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'shipping'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Đang giao
          </button>
          <button
            onClick={() => setActiveFilter('completed')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'completed'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Hoàn thành
          </button>
          <button
            onClick={() => setActiveFilter('cancelled')}
            className={`flex h-10 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium transition-colors ${
              activeFilter === 'cancelled'
                ? 'bg-primary text-slate-900'
                : 'bg-primary/20 text-slate-800 hover:bg-primary/30'
            }`}
          >
            Đã hủy
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        )}

        {/* Orders Table */}
        {!loading && currentOrders.length > 0 ? (
          <>
            <div className="py-3">
              <div className="flex overflow-hidden rounded-lg border border-primary/20 bg-transparent overflow-x-auto">
                <table className="flex-1 w-full text-left">
                  <thead>
                    <tr className="bg-primary/20">
                      <th className="px-4 py-3 text-slate-900 text-sm font-medium leading-normal min-w-[120px]">
                        Mã Đơn Hàng
                      </th>
                      <th className="px-4 py-3 text-slate-900 text-sm font-medium leading-normal min-w-[100px] hidden md:table-cell">
                        Ngày Đặt
                      </th>
                      <th className="px-4 py-3 text-slate-900 text-sm font-medium leading-normal min-w-[100px] hidden sm:table-cell">
                        Tổng Tiền
                      </th>
                      <th className="px-4 py-3 text-slate-900 text-sm font-medium leading-normal min-w-[120px] hidden lg:table-cell">
                        Trạng Thái
                      </th>
                      <th className="px-4 py-3 text-slate-900 text-sm font-medium leading-normal min-w-[120px]">
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody ref={tableRef}>
                    {currentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-t border-t-primary/20 hover:bg-primary/10 transition-colors cursor-pointer"
                        onClick={() => handleViewDetails(order.id)}
                      >
                        <td className="h-[72px] px-4 py-2 text-slate-800 text-sm font-medium">
                          #{order.id}
                        </td>
                        <td className="h-[72px] px-4 py-2 text-slate-600 text-sm font-normal hidden md:table-cell">
                          {order.date}
                        </td>
                        <td className="h-[72px] px-4 py-2 text-slate-600 text-sm font-normal hidden sm:table-cell">
                          {order.total}
                        </td>
                        <td className="h-[72px] px-4 py-2 text-sm font-normal hidden lg:table-cell">
                          <div className={`inline-flex items-center justify-center rounded-full py-1 px-3 text-xs font-medium ${order.statusColor}`}>
                            {order.statusText}
                          </div>
                        </td>
                        <td className="h-[72px] px-4 py-2 text-sm font-normal">
                          <div className="flex gap-2 flex-wrap">
                            {(order.status === 'completed' || order.status === 'cancelled') && (
                              <button
                                onClick={(e) => handleReorder(order.id, e)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-[#0e1b13] rounded-lg text-xs font-bold hover:bg-opacity-90 transition-all hover:shadow-md"
                              >
                                <span className="material-symbols-outlined text-sm">refresh</span>
                                Đặt lại
                              </button>
                            )}
                            {(order.status === 'pending' || order.status === 'confirmed') && (
                              <button
                                onClick={(e) => handleCancelOrder(order.id, e)}
                                disabled={cancellingOrderId === order.id}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {cancellingOrderId === order.id ? (
                                  <>
                                    <span className="animate-spin material-symbols-outlined text-sm">progress_activity</span>
                                    Đang hủy...
                                  </>
                                ) : (
                                  <>
                                    <span className="material-symbols-outlined text-sm">cancel</span>
                                    Hủy
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              onClick={(e) => handleViewDetails(order.id, e)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-primary text-primary rounded-lg text-xs font-bold hover:bg-primary hover:text-[#0e1b13] transition-all hover:shadow-md"
                            >
                              <span className="material-symbols-outlined text-sm">visibility</span>
                              Chi tiết
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center p-4 gap-1">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="flex size-10 items-center justify-center text-slate-600 hover:text-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                
                {getPageNumbers().map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`text-sm leading-normal flex size-10 items-center justify-center rounded-full transition-colors ${
                      currentPage === page
                        ? 'font-bold text-slate-900 bg-primary'
                        : 'font-normal text-slate-600 hover:text-slate-900 hover:bg-primary/20'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <span className="text-sm font-normal leading-normal flex size-10 items-center justify-center text-slate-400">
                    ...
                  </span>
                )}
                
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="flex size-10 items-center justify-center text-slate-600 hover:text-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            )}
          </>
        ) : (
          /* Empty State */
          !loading && (
          <div className="flex flex-col items-center justify-center gap-6 text-center border-2 border-dashed border-primary/20 rounded-xl p-12 mt-6">
            <div className="flex items-center justify-center size-16 rounded-full bg-primary/20 text-primary">
              <span className="material-symbols-outlined" style={{ fontSize: '32px' }}>
                receipt_long
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-bold text-slate-900">
                {activeFilter === 'all' ? 'Bạn chưa có đơn hàng nào' : `Không có đơn hàng ${getStatusText(activeFilter).toLowerCase()}`}
              </h3>
              <p className="text-slate-600 max-w-sm">
                {activeFilter === 'all' 
                  ? 'Có vẻ như bạn chưa đặt món nào cả. Hãy khám phá thực đơn và tìm món đồ uống yêu thích của bạn nhé!'
                  : 'Thử chọn bộ lọc khác để xem đơn hàng của bạn.'}
              </p>
            </div>
            {activeFilter === 'all' && (
              <button
                onClick={() => navigate('/products')}
                className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-6 bg-primary text-slate-900 text-base font-bold leading-normal tracking-[0.015em] hover:bg-green-400 transition-colors"
              >
                <span className="truncate">Khám phá thực đơn</span>
              </button>
            )}
          </div>
          )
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

export default OrderHistoryPage;
