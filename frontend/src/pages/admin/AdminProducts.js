import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import AdminHeader from "../../components/AdminHeader";
import { productsApi, adminApi, assetUrl } from "../../services/api";
import { useFadeIn, useStaggerAnimation } from "../../hooks/useGsapAnimation";
import createLogger from "../../utils/logger";
import Toast from "../../components/Toast";

const logger = createLogger('AdminProducts');

const CATEGORIES = [
  { value: 'all', label: 'Tất cả' },
  { value: 'Cà Phê', label: 'Cà Phê' },
  { value: 'Trà Sữa', label: 'Trà Sữa' },
  { value: 'Nước Ép', label: 'Nước Ép' },
  { value: 'Sinh Tố', label: 'Sinh Tố' },
  { value: 'Khác', label: 'Khác' },
];

const AdminProducts = () => {
  const navigate = useNavigate();
  
  // Data state
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const ITEMS_PER_PAGE = 10;
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all"); // all, inStock, outOfStock
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [selectedProducts, setSelectedProducts] = useState([]);
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'
  const [editingProduct, setEditingProduct] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Cà Phê',
    inStock: true,
    featured: false,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Toast
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  
  // Animations
  const contentRef = useFadeIn(0.6);
  const tableRowsRef = useStaggerAnimation(0.05, 0.4);
  
  // File input ref
  const fileInputRef = useRef(null);

  // Fetch products
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      };
      
      // Add filters
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (searchTerm) params.q = searchTerm;
      if (stockFilter === 'inStock') params.inStock = true;
      if (stockFilter === 'outOfStock') params.inStock = false;
      
      // Backend price range filter
      if (priceRange.min !== '') params.minPrice = priceRange.min;
      if (priceRange.max !== '') params.maxPrice = priceRange.max;
      
      const response = await productsApi.getProducts(params);
      
      if (response.success) {
        setProducts(response.data);
        setTotalPages(response.pages || 1);
        setTotalProducts(response.total || 0);
        logger.info('Products loaded:', response.data.length);
      }
    } catch (err) {
      logger.error('Failed to fetch products:', err);
      setError('Không thể tải sản phẩm. Vui lòng thử lại.');
      showToast('Không thể tải sản phẩm', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [currentPage, selectedCategory, searchTerm, stockFilter, priceRange]);

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedProducts(products.map((product) => product._id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleSelectProduct = (productId) => {
    if (selectedProducts.includes(productId)) {
      setSelectedProducts(selectedProducts.filter((id) => id !== productId));
    } else {
      setSelectedProducts([...selectedProducts, productId]);
    }
  };

  // Modal handlers
  const openCreateModal = () => {
    setModalMode('create');
    setEditingProduct(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'Cà Phê',
      inStock: true,
      featured: false,
    });
    setImageFile(null);
    setImagePreview(null);
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setModalMode('edit');
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price,
      category: product.category,
      inStock: product.inStock,
      featured: product.featured || false,
    });
    setImageFile(null);
    setImagePreview(product.image ? assetUrl(product.image) : null);
    setShowModal(true);
  };

  const closeModal = () => {
    if (!submitting) {
      setShowModal(false);
      setEditingProduct(null);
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

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        showToast('Vui lòng chọn file hình ảnh', 'error');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showToast('Kích thước ảnh không được vượt quá 5MB', 'error');
        return;
      }
      
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name.trim()) {
      showToast('Vui lòng nhập tên sản phẩm', 'error');
      return;
    }
    
    if (!formData.price || formData.price <= 0) {
      showToast('Vui lòng nhập giá hợp lệ', 'error');
      return;
    }
    
    if (modalMode === 'create' && !imageFile) {
      showToast('Vui lòng chọn hình ảnh sản phẩm', 'error');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const data = new FormData();
      data.append('name', formData.name.trim());
      data.append('description', formData.description.trim());
      data.append('price', formData.price);
      data.append('category', formData.category);
      data.append('inStock', formData.inStock);
      data.append('featured', formData.featured);
      
      if (imageFile) {
        data.append('image', imageFile);
      }
      
      if (modalMode === 'create') {
        await adminApi.createProduct(data);
        showToast('Tạo sản phẩm thành công!', 'success');
        logger.info('Product created successfully');
      } else {
        await adminApi.updateProduct(editingProduct._id, data);
        showToast('Cập nhật sản phẩm thành công!', 'success');
        logger.info('Product updated successfully');
      }
      
      closeModal();
      fetchProducts();
    } catch (err) {
      logger.error('Failed to save product:', err);
      showToast(
        err.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler
  const handleDelete = async (product) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) {
      return;
    }
    
    try {
      await adminApi.deleteProduct(product._id);
      showToast('Xóa sản phẩm thành công!', 'success');
      logger.info('Product deleted:', product._id);
      
      // Reload products
      fetchProducts();
    } catch (err) {
      logger.error('Failed to delete product:', err);
      showToast(
        err.response?.data?.message || 'Không thể xóa sản phẩm',
        'error'
      );
    }
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0) {
      showToast('Vui lòng chọn ít nhất một sản phẩm để xóa', 'error');
      return;
    }

    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedProducts.length} sản phẩm đã chọn?`)) {
      return;
    }

    try {
      // Delete all selected products
      await Promise.all(
        selectedProducts.map(productId => adminApi.deleteProduct(productId))
      );
      
      showToast(`Đã xóa ${selectedProducts.length} sản phẩm thành công!`, 'success');
      logger.info('Bulk delete completed:', selectedProducts.length);
      
      // Clear selection and reload
      setSelectedProducts([]);
      fetchProducts();
    } catch (err) {
      logger.error('Failed to bulk delete:', err);
      showToast('Có lỗi khi xóa sản phẩm', 'error');
    }
  };

  // Toast helper
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  // Badge helpers
  const getStockBadgeClass = (inStock) => {
    return inStock
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";
  };

  const getCategoryLabel = (categoryValue) => {
    const cat = CATEGORIES.find(c => c.value === categoryValue);
    return cat ? cat.label : categoryValue;
  };

  return (
    <div className="flex min-h-screen w-full">
      <AdminSidebar />

      <div className="flex flex-1 flex-col">
        <AdminHeader />

        <main className="flex-1 p-6 lg:p-8 bg-background-light">
          <div className="w-full max-w-7xl mx-auto" ref={contentRef}>
            {/* Breadcrumbs */}
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-gray-500 text-sm font-medium leading-normal">
                Dashboard
              </span>
              <span className="text-gray-500 text-sm font-medium leading-normal">
                /
              </span>
              <span className="text-[#0e1b13] text-sm font-medium leading-normal">
                Sản phẩm
              </span>
            </div>

            {/* Page Heading */}
            <div className="flex flex-wrap justify-between gap-4 items-center mb-6">
              <div className="flex flex-col gap-2">
                <h1 className="text-[#0e1b13] text-3xl font-bold leading-tight tracking-tight">
                  Quản Lý Sản Phẩm
                </h1>
                <p className="text-gray-600 text-base font-normal leading-normal">
                  Thêm mới, chỉnh sửa và quản lý tất cả sản phẩm của bạn tại đây.
                </p>
              </div>
            </div>

            {/* Search and Actions Bar */}
            <div className="flex flex-col gap-4 mb-4">
              {/* Search and Primary Filters */}
              <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="flex gap-2 flex-1">
                  {/* Search */}
                  <label className="flex flex-col h-12 w-full max-w-md">
                    <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                      <div className="text-gray-500 flex bg-white items-center justify-center pl-4 rounded-l-lg border border-gray-300 border-r-0">
                        <span className="material-symbols-outlined">search</span>
                      </div>
                      <input
                        type="text"
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-gray-300 bg-white h-full placeholder:text-gray-500 px-4 rounded-l-none border-l-0 pl-2 text-sm font-normal leading-normal"
                        placeholder="Tìm kiếm theo tên sản phẩm..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setCurrentPage(1);
                        }}
                      />
                    </div>
                  </label>
                  
                  {/* Category Filter */}
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-12 px-4 rounded-lg bg-white border border-gray-300 text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                
                <div className="flex gap-2 items-center">
                  {selectedProducts.length > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      className="flex items-center justify-center overflow-hidden rounded-lg h-12 bg-red-500 text-white gap-2 text-sm font-bold leading-normal tracking-[0.015em] px-5 hover:bg-red-600"
                    >
                      <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                        delete
                      </span>
                      <span className="truncate">Xóa ({selectedProducts.length})</span>
                    </button>
                  )}
                  <button
                    onClick={openCreateModal}
                    className="flex items-center justify-center overflow-hidden rounded-lg h-12 bg-primary text-[#0e1b13] gap-2 text-sm font-bold leading-normal tracking-[0.015em] px-5 hover:bg-opacity-90"
                  >
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                      add
                    </span>
                    <span className="truncate">Thêm Sản Phẩm Mới</span>
                  </button>
                </div>
              </div>

              {/* Advanced Filters */}
              <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">Lọc nâng cao:</span>
                </div>
                
                {/* Stock Filter */}
                <select
                  value={stockFilter}
                  onChange={(e) => {
                    setStockFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="inStock">Còn hàng</option>
                  <option value="outOfStock">Hết hàng</option>
                </select>

                {/* Price Range */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Giá:</span>
                  <input
                    type="number"
                    placeholder="Từ"
                    value={priceRange.min}
                    onChange={(e) => {
                      setPriceRange(prev => ({ ...prev, min: e.target.value }));
                      setCurrentPage(1);
                    }}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <span className="text-gray-400">-</span>
                  <input
                    type="number"
                    placeholder="Đến"
                    value={priceRange.max}
                    onChange={(e) => {
                      setPriceRange(prev => ({ ...prev, max: e.target.value }));
                      setCurrentPage(1);
                    }}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <span className="text-sm text-gray-600">VNĐ</span>
                </div>

                {/* Reset Filters */}
                {(stockFilter !== 'all' || priceRange.min !== '' || priceRange.max !== '' || searchTerm !== '' || selectedCategory !== 'all') && (
                  <button
                    onClick={() => {
                      setStockFilter('all');
                      setPriceRange({ min: '', max: '' });
                      setSearchTerm('');
                      setSelectedCategory('all');
                      setCurrentPage(1);
                    }}
                    className="px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg border border-red-300"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>

            {/* Stats Bar */}
            {!loading && !error && (
              <div className="mb-4 p-3 bg-white rounded-lg border border-gray-200">
                <p className="text-sm text-gray-600">
                  Hiển thị <span className="font-semibold text-gray-900">{products.length}</span> sản phẩm 
                  {totalProducts > products.length && (
                    <span> trên tổng số <span className="font-semibold text-gray-900">{totalProducts}</span></span>
                  )}
                </p>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
                <span className="material-symbols-outlined text-6xl text-red-400 mb-4">error</span>
                <p className="text-xl text-gray-600 mb-4">{error}</p>
                <button
                  onClick={fetchProducts}
                  className="px-6 py-3 bg-primary text-[#0e1b13] rounded-lg font-bold hover:bg-opacity-90"
                >
                  Thử lại
                </button>
              </div>
            )}

            {/* Products Table */}
            {!loading && !error && (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                      <tr>
                        <th scope="col" className="p-4">
                          <div className="flex items-center">
                            <input
                              id="checkbox-all"
                              type="checkbox"
                              className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                              checked={selectedProducts.length === products.length && products.length > 0}
                              onChange={handleSelectAll}
                            />
                            <label htmlFor="checkbox-all" className="sr-only">checkbox</label>
                          </div>
                        </th>
                        <th scope="col" className="px-6 py-3">Sản phẩm</th>
                        <th scope="col" className="px-6 py-3">Danh mục</th>
                        <th scope="col" className="px-6 py-3">Giá</th>
                        <th scope="col" className="px-6 py-3">Trạng thái</th>
                        <th scope="col" className="px-6 py-3">Nổi bật</th>
                        <th scope="col" className="px-6 py-3">Hành động</th>
                      </tr>
                    </thead>
                    <tbody ref={tableRowsRef}>
                      {products.length > 0 ? (
                        products.map((product, index) => (
                          <tr key={product._id} className="bg-white border-b hover:bg-gray-50">
                            <td className="w-4 p-4">
                              <div className="flex items-center">
                                <input
                                  id={`checkbox-table-${index + 1}`}
                                  type="checkbox"
                                  className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                                  checked={selectedProducts.includes(product._id)}
                                  onChange={() => handleSelectProduct(product._id)}
                                />
                                <label htmlFor={`checkbox-table-${index + 1}`} className="sr-only">checkbox</label>
                              </div>
                            </td>
                            <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap flex items-center gap-3">
                              <img
                                src={assetUrl(product.image) || 'https://via.placeholder.com/40'}
                                alt={product.name}
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                              <div className="max-w-xs truncate">{product.name}</div>
                            </th>
                            <td className="px-6 py-4">{getCategoryLabel(product.category)}</td>
                            <td className="px-6 py-4">{Number(product.price).toLocaleString('vi-VN')}đ</td>
                            <td className="px-6 py-4">
                              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${getStockBadgeClass(product.inStock)}`}>
                                {product.inStock ? 'Còn hàng' : 'Hết hàng'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {product.featured ? (
                                <span className="text-yellow-500">★</span>
                              ) : (
                                <span className="text-gray-300">☆</span>
                              )}
                            </td>
                            <td className="px-6 py-4 flex items-center gap-2">
                              <button
                                onClick={() => openEditModal(product)}
                                className="p-2 text-gray-500 hover:text-[#0e1b13] rounded-lg hover:bg-gray-100"
                                title="Chỉnh sửa"
                              >
                                <span className="material-symbols-outlined text-xl">edit</span>
                              </button>
                              <button
                                onClick={() => handleDelete(product)}
                                className="p-2 text-gray-500 hover:text-red-600 rounded-lg hover:bg-gray-100"
                                title="Xóa"
                              >
                                <span className="material-symbols-outlined text-xl">delete</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                            Không tìm thấy sản phẩm nào
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav aria-label="Table navigation" className="flex items-center justify-between p-4">
                    <span className="text-sm font-normal text-gray-500">
                      Trang <span className="font-semibold text-gray-900">{currentPage}</span> / <span className="font-semibold text-gray-900">{totalPages}</span>
                    </span>
                    <ul className="inline-flex -space-x-px text-sm h-8">
                      {/* Previous Button */}
                      <li>
                        <button
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="flex items-center justify-center px-3 h-8 ml-0 leading-tight text-gray-500 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Trước
                        </button>
                      </li>
                      
                      {/* First Page */}
                      {currentPage > 3 && (
                        <>
                          <li>
                            <button
                              onClick={() => setCurrentPage(1)}
                              className="flex items-center justify-center px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700"
                            >
                              1
                            </button>
                          </li>
                          {currentPage > 4 && (
                            <li>
                              <span className="flex items-center justify-center px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300">
                                ...
                              </span>
                            </li>
                          )}
                        </>
                      )}
                      
                      {/* Current ± 2 Pages */}
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(page => {
                          return page >= currentPage - 2 && page <= currentPage + 2;
                        })
                        .map(page => (
                          <li key={page}>
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`flex items-center justify-center px-3 h-8 leading-tight border ${
                                currentPage === page
                                  ? 'text-[#0e1b13] bg-primary/30 border-gray-300'
                                  : 'text-gray-500 bg-white border-gray-300 hover:bg-gray-100 hover:text-gray-700'
                              }`}
                            >
                              {page}
                            </button>
                          </li>
                        ))}
                      
                      {/* Last Page */}
                      {currentPage < totalPages - 2 && (
                        <>
                          {currentPage < totalPages - 3 && (
                            <li>
                              <span className="flex items-center justify-center px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300">
                                ...
                              </span>
                            </li>
                          )}
                          <li>
                            <button
                              onClick={() => setCurrentPage(totalPages)}
                              className="flex items-center justify-center px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700"
                            >
                              {totalPages}
                            </button>
                          </li>
                        </>
                      )}
                      
                      {/* Next Button */}
                      <li>
                        <button
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="flex items-center justify-center px-3 h-8 leading-tight text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Sau
                        </button>
                      </li>
                    </ul>
                  </nav>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Product Form Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">
                {modalMode === 'create' ? 'Thêm Sản Phẩm Mới' : 'Chỉnh Sửa Sản Phẩm'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Product Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tên sản phẩm <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Nhập tên sản phẩm"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Mô tả sản phẩm"
                />
              </div>

              {/* Price and Category */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Giá (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    min="0"
                    step="1000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="0"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Danh mục <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  >
                    {CATEGORIES.filter(c => c.value !== 'all').map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hình ảnh {modalMode === 'create' && <span className="text-red-500">*</span>}
                </label>
                <div className="mt-1 flex items-center gap-4">
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-20 h-20 rounded-lg object-cover border border-gray-300"
                    />
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
                  >
                    {imagePreview ? 'Thay đổi ảnh' : 'Chọn ảnh'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">PNG, JPG, GIF tối đa 5MB</p>
              </div>

              {/* Stock and Featured */}
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="inStock"
                    checked={formData.inStock}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Còn hàng</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="featured"
                    checked={formData.featured}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Sản phẩm nổi bật</span>
                </label>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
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
                  className="px-6 py-2 bg-primary text-[#0e1b13] rounded-lg font-bold hover:bg-opacity-90 disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#0e1b13]"></div>
                  )}
                  {modalMode === 'create' ? 'Tạo sản phẩm' : 'Cập nhật'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ ...toast, show: false })}
        />
      )}
    </div>
  );
};

export default AdminProducts;
