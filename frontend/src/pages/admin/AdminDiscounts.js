import React, { useState, useEffect, useRef } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import AdminHeader from '../../components/AdminHeader';
import { adminApi } from '../../services/api';
import Toast from '../../components/Toast';
import createLogger from '../../utils/logger';

const logger = createLogger('AdminDiscounts');

const AdminDiscounts = () => {
  // State management
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, active, expired, upcoming
  const [typeFilter, setTypeFilter] = useState('all'); // all, percentage, fixed
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPromotions, setTotalPromotions] = useState(0);
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create or edit
  const [editingPromotion, setEditingPromotion] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    code: '',
    discount: '',
    discountType: 'percentage',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    minOrderAmount: '',
    maxDiscount: '',
    usageLimit: '',
    active: true,
  });
  
  // Toast state
  const [toast, setToast] = useState(null);

  // Fetch promotions
  const fetchPromotions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await adminApi.getPromotions({
        page: currentPage,
        limit: 10,
        q: searchQuery || undefined,
      });

      let data = response.data || [];

      // Client-side filtering for status and type
      if (statusFilter !== 'all') {
        data = data.filter(promo => getPromotionStatus(promo) === statusFilter);
      }

      if (typeFilter !== 'all') {
        data = data.filter(promo => promo.discountType === typeFilter);
      }

      setPromotions(data);
      setTotalPromotions(data.length);
      setTotalPages(Math.ceil(data.length / 10));
      
      logger.info('Promotions loaded:', data.length);
    } catch (err) {
      logger.error('Failed to fetch promotions:', err);
      setError('Không thể tải danh sách mã giảm giá');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromotions();
  }, [currentPage, searchQuery, statusFilter, typeFilter]);

  // Calculate promotion status
  const getPromotionStatus = (promotion) => {
    if (!promotion.active) return 'inactive';
    
    const now = new Date();
    const start = new Date(promotion.startDate);
    const end = new Date(promotion.endDate);
    
    if (now < start) return 'upcoming';
    if (now > end) return 'expired';
    if (promotion.usageLimit && promotion.usageCount >= promotion.usageLimit) return 'used_up';
    return 'active';
  };

  // Get status info for display
  const getStatusInfo = (promotion) => {
    const status = getPromotionStatus(promotion);
    switch (status) {
      case 'active':
        return { label: 'Hoạt động', color: 'bg-green-100 text-green-800' };
      case 'expired':
        return { label: 'Hết hạn', color: 'bg-gray-200 text-gray-800' };
      case 'upcoming':
        return { label: 'Sắp diễn ra', color: 'bg-blue-100 text-blue-800' };
      case 'used_up':
        return { label: 'Hết lượt', color: 'bg-red-100 text-red-800' };
      case 'inactive':
        return { label: 'Tạm dừng', color: 'bg-yellow-100 text-yellow-800' };
      default:
        return { label: status, color: 'bg-gray-200 text-gray-800' };
    }
  };

  // Modal handlers
  const openCreateModal = () => {
    setModalMode('create');
    setEditingPromotion(null);
    setFormData({
      title: '',
      description: '',
      code: '',
      discount: '',
      discountType: 'percentage',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      minOrderAmount: '',
      maxDiscount: '',
      usageLimit: '',
      active: true,
    });
    setShowModal(true);
  };

  const openEditModal = (promotion) => {
    setModalMode('edit');
    setEditingPromotion(promotion);
    setFormData({
      title: promotion.title || '',
      description: promotion.description || '',
      code: promotion.code || '',
      discount: promotion.discount || '',
      discountType: promotion.discountType || 'percentage',
      startDate: promotion.startDate ? new Date(promotion.startDate).toISOString().split('T')[0] : '',
      endDate: promotion.endDate ? new Date(promotion.endDate).toISOString().split('T')[0] : '',
      minOrderAmount: promotion.minOrderAmount || '',
      maxDiscount: promotion.maxDiscount || '',
      usageLimit: promotion.usageLimit || '',
      active: promotion.active !== false,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (!submitting) {
      setShowModal(false);
      setEditingPromotion(null);
    }
  };

  // Form handlers
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.title.trim()) {
      showToast('Vui lòng nhập tên mã giảm giá', 'error');
      return;
    }

    if (!formData.code.trim()) {
      showToast('Vui lòng nhập mã code', 'error');
      return;
    }

    if (!formData.discount || formData.discount <= 0) {
      showToast('Vui lòng nhập giá trị giảm giá hợp lệ', 'error');
      return;
    }

    if (formData.discountType === 'percentage' && formData.discount > 100) {
      showToast('Giảm giá phần trăm không được vượt quá 100%', 'error');
      return;
    }

    if (!formData.endDate) {
      showToast('Vui lòng chọn ngày kết thúc', 'error');
      return;
    }

    if (new Date(formData.startDate) >= new Date(formData.endDate)) {
      showToast('Ngày kết thúc phải sau ngày bắt đầu', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const data = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        code: formData.code.trim().toUpperCase(),
        discount: parseFloat(formData.discount),
        discountType: formData.discountType,
        startDate: formData.startDate,
        endDate: formData.endDate,
        minOrderAmount: formData.minOrderAmount ? parseFloat(formData.minOrderAmount) : 0,
        maxDiscount: formData.maxDiscount ? parseFloat(formData.maxDiscount) : null,
        usageLimit: formData.usageLimit ? parseInt(formData.usageLimit) : null,
        active: formData.active,
      };

      if (modalMode === 'create') {
        await adminApi.createPromotion(data);
        showToast('Tạo mã giảm giá thành công!', 'success');
        logger.info('Promotion created successfully');
      } else {
        await adminApi.updatePromotion(editingPromotion._id, data);
        showToast('Cập nhật mã giảm giá thành công!', 'success');
        logger.info('Promotion updated successfully');
      }

      closeModal();
      fetchPromotions();
    } catch (err) {
      logger.error('Failed to save promotion:', err);
      showToast(
        err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler
  const handleDelete = async (promotion) => {
    if (!window.confirm(`Bạn có chắc muốn xóa mã giảm giá "${promotion.code}"?`)) {
      return;
    }

    try {
      await adminApi.deletePromotion(promotion._id);
      showToast('Xóa mã giảm giá thành công!', 'success');
      logger.info('Promotion deleted:', promotion._id);
      fetchPromotions();
    } catch (err) {
      logger.error('Failed to delete promotion:', err);
      showToast(
        err.response?.data?.message || 'Không thể xóa mã giảm giá',
        'error'
      );
    }
  };

  // Toast helper
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  // Format value for display
  const formatValue = (promotion) => {
    if (promotion.discountType === 'percentage') {
      return `${promotion.discount}%`;
    }
    return `${promotion.discount.toLocaleString('vi-VN')}₫`;
  };

  // Format usage
  const formatUsage = (promotion) => {
    if (!promotion.usageLimit) {
      return 'Không giới hạn';
    }
    return `${promotion.usageCount || 0}/${promotion.usageLimit}`;
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />

      <div className="flex flex-1 flex-col">
        <AdminHeader />

        <main className="flex-1 p-6 lg:p-8 bg-background-light">
          <div className="w-full max-w-7xl mx-auto">
            {/* Page Heading */}
            <div className="flex flex-wrap justify-between gap-4 items-center mb-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[#0e1b13] text-3xl font-bold leading-tight tracking-tight">
                  Quản Lý Mã Giảm Giá
                </h1>
                <p className="text-gray-600 text-base font-normal leading-normal">
                  Tạo và quản lý các chương trình khuyến mãi của cửa hàng.
                </p>
              </div>
              <button
                onClick={openCreateModal}
                className="flex items-center justify-center overflow-hidden rounded-lg h-12 bg-primary text-[#0e1b13] gap-2 text-sm font-bold leading-normal tracking-[0.015em] px-5 hover:bg-opacity-90"
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                  add_circle
                </span>
                <span className="truncate">Thêm mã mới</span>
              </button>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col gap-4 mb-4">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search */}
                <label className="flex flex-col h-12 w-full max-w-md">
                  <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                    <div className="text-gray-500 flex bg-white items-center justify-center pl-4 rounded-l-lg border border-gray-300 border-r-0">
                      <span className="material-symbols-outlined">search</span>
                    </div>
                    <input
                      type="text"
                      className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-gray-300 bg-white h-full placeholder:text-gray-500 px-4 rounded-l-none border-l-0 pl-2 text-sm font-normal leading-normal"
                      placeholder="Tìm kiếm theo tên hoặc mã code..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                  </div>
                </label>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-12 px-4 rounded-lg bg-white border border-gray-300 text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="active">Hoạt động</option>
                  <option value="expired">Hết hạn</option>
                  <option value="upcoming">Sắp diễn ra</option>
                </select>

                {/* Type Filter */}
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-12 px-4 rounded-lg bg-white border border-gray-300 text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="all">Tất cả loại</option>
                  <option value="percentage">Phần trăm</option>
                  <option value="fixed">Số tiền cố định</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    <span className="text-gray-600">Đang tải...</span>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-4xl text-red-500 mb-2">
                      error
                    </span>
                    <p className="text-red-600 font-medium">{error}</p>
                    <button
                      onClick={fetchPromotions}
                      className="mt-3 px-4 py-2 bg-primary text-[#0e1b13] rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      Thử lại
                    </button>
                  </div>
                </div>
              ) : promotions.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-4xl text-gray-400 mb-2">
                      confirmation_number
                    </span>
                    <p className="text-gray-600">Chưa có mã giảm giá nào</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr className="text-left text-[#0e1b13]">
                        <th className="p-4 font-medium">Mã Code</th>
                        <th className="p-4 font-medium">Tên & Mô tả</th>
                        <th className="p-4 font-medium">Loại & Giá trị</th>
                        <th className="p-4 font-medium">Thời hạn</th>
                        <th className="p-4 font-medium">Sử dụng</th>
                        <th className="p-4 font-medium">Trạng thái</th>
                        <th className="p-4 font-medium text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {promotions.map((promotion) => {
                        const statusInfo = getStatusInfo(promotion);
                        return (
                          <tr key={promotion._id} className="hover:bg-gray-50 transition-colors">
                            <td className="p-4 font-semibold text-primary">
                              {promotion.code}
                            </td>
                            <td className="p-4">
                              <div>
                                <p className="font-medium text-gray-900">{promotion.title}</p>
                                {promotion.description && (
                                  <p className="text-xs text-gray-500 mt-1">{promotion.description}</p>
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                promotion.discountType === 'percentage' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                              }`}>
                                {promotion.discountType === 'percentage' ? 'Phần trăm' : 'Cố định'}
                              </span>
                              <p className="mt-1 font-semibold">{formatValue(promotion)}</p>
                            </td>
                            <td className="p-4 text-xs">
                              <div>
                                <p className="text-gray-500">Từ: {new Date(promotion.startDate).toLocaleDateString('vi-VN')}</p>
                                <p className="text-gray-500">Đến: {new Date(promotion.endDate).toLocaleDateString('vi-VN')}</p>
                              </div>
                            </td>
                            <td className="p-4">
                              {formatUsage(promotion)}
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}>
                                {statusInfo.label}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openEditModal(promotion)}
                                  className="p-1.5 rounded-md hover:bg-primary/20 transition-colors"
                                  title="Chỉnh sửa"
                                >
                                  <span className="material-symbols-outlined !text-xl">edit</span>
                                </button>
                                <button
                                  onClick={() => handleDelete(promotion)}
                                  className="p-1.5 rounded-md hover:bg-red-100 text-red-600 transition-colors"
                                  title="Xóa"
                                >
                                  <span className="material-symbols-outlined !text-xl">delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-gray-600">
                  Hiển thị <span className="font-medium">{(currentPage - 1) * 10 + 1}-{Math.min(currentPage * 10, totalPromotions)}</span> trên <span className="font-medium">{totalPromotions}</span> mã
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50"
                    disabled={currentPage === 1}
                  >
                    <span className="material-symbols-outlined text-lg">chevron_left</span>
                  </button>
                  <span className="text-sm text-gray-600 px-3">
                    Trang {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    className="flex items-center justify-center h-9 w-9 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50"
                    disabled={currentPage === totalPages}
                  >
                    <span className="material-symbols-outlined text-lg">chevron_right</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Promotion Form Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">
                {modalMode === 'create' ? 'Thêm Mã Giảm Giá Mới' : 'Chỉnh Sửa Mã Giảm Giá'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tên mã giảm giá <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="VD: Giảm giá mùa hè"
                  required
                />
              </div>

              {/* Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mã code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 uppercase"
                  placeholder="VD: SUMMER20"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">Mã sẽ tự động viết hoa</p>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Mô tả chi tiết về chương trình..."
                />
              </div>

              {/* Discount Type and Value */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Loại giảm giá <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="discountType"
                    value={formData.discountType}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  >
                    <option value="percentage">Phần trăm</option>
                    <option value="fixed">Số tiền cố định</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Giá trị {formData.discountType === 'percentage' ? '(%)' : '(VNĐ)'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="discount"
                    value={formData.discount}
                    onChange={handleInputChange}
                    min="0"
                    max={formData.discountType === 'percentage' ? '100' : undefined}
                    step={formData.discountType === 'percentage' ? '1' : '1000'}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ngày bắt đầu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ngày kết thúc <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>
              </div>

              {/* Advanced Options */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Đơn hàng tối thiểu (VNĐ)
                  </label>
                  <input
                    type="number"
                    name="minOrderAmount"
                    value={formData.minOrderAmount}
                    onChange={handleInputChange}
                    min="0"
                    step="1000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="0"
                  />
                </div>

                {formData.discountType === 'percentage' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Giảm tối đa (VNĐ)
                    </label>
                    <input
                      type="number"
                      name="maxDiscount"
                      value={formData.maxDiscount}
                      onChange={handleInputChange}
                      min="0"
                      step="1000"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                      placeholder="Không giới hạn"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Giới hạn sử dụng
                  </label>
                  <input
                    type="number"
                    name="usageLimit"
                    value={formData.usageLimit}
                    onChange={handleInputChange}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Không giới hạn"
                  />
                </div>
              </div>

              {/* Active Status */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="active"
                  checked={formData.active}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                />
                <label className="text-sm font-medium text-gray-700">
                  Kích hoạt mã giảm giá ngay
                </label>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-primary text-[#0e1b13] rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#0e1b13]"></div>}
                  {modalMode === 'create' ? 'Tạo mã giảm giá' : 'Cập nhật'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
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

export default AdminDiscounts;
