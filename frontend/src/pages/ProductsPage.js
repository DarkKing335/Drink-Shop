import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { productsApi, assetUrl } from '../services/api';
import createLogger from '../utils/logger';
import { useFadeIn, useStaggerAnimation } from '../hooks/useGsapAnimation';
import { useCart } from '../context/CartContext';
import Toast from '../components/Toast';
import ProductCardSkeleton from '../components/ProductCardSkeleton';

const logger = createLogger('ProductsPage');

const CATEGORIES = [
  { id: 'all', name: 'Tất cả', icon: 'grid_view' },
  { id: 'Cà Phê', name: 'Cà Phê', icon: 'coffee' },
  { id: 'Trà Sữa', name: 'Trà Sữa', icon: 'local_cafe' },
  { id: 'Nước Ép', name: 'Nước Ép', icon: 'emoji_food_beverage' },
  { id: 'Sinh Tố', name: 'Sinh Tố', icon: 'blender' },
  { id: 'Khác', name: 'Khác', icon: 'category' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price-asc', label: 'Giá: Thấp → Cao' },
  { value: 'price-desc', label: 'Giá: Cao → Thấp' },
  { value: 'name-asc', label: 'Tên: A → Z' },
  { value: 'name-desc', label: 'Tên: Z → A' },
];

const ProductsPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  
  const { addToCart } = useCart();
  const contentRef = useFadeIn(0.6);
  const productsGridRef = useStaggerAnimation(0.05, 0.3);

  const ITEMS_PER_PAGE = 12;

  // Get category and search from URL params
  const categoryParam = searchParams.get('category');
  const searchQuery = searchParams.get('search');

  useEffect(() => {
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, [categoryParam]);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      let response;
      
      if (searchQuery) {
        // Search mode
        response = await productsApi.searchProducts(searchQuery, {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          sort: sortBy,
        });
        logger.info('Search results:', response);
      } else if (selectedCategory && selectedCategory !== 'all') {
        // Category filter mode
        response = await productsApi.getProducts({ 
          category: selectedCategory,
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          sort: sortBy,
        });
        logger.info('Category products:', response);
      } else {
        // All products
        response = await productsApi.getProducts({
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          sort: sortBy,
        });
        logger.info('All products:', response);
      }

      if (response.success) {
        setProducts(response.data);
        setTotalPages(response.pages || 1);
        setTotalProducts(response.total || 0);
      } else {
        setProducts([]);
        setTotalPages(1);
        setTotalProducts(0);
      }
    } catch (err) {
      logger.error('Failed to fetch products:', err);
      setError('Không thể tải sản phẩm. Vui lòng thử lại.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchQuery, sortBy, currentPage]);

  const handleCategoryClick = (categoryId) => {
    setSelectedCategory(categoryId);
    setCurrentPage(1); // Reset to page 1 when changing category
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setCurrentPage(1); // Reset to page 1 when changing sort
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product, e) => {
    e.stopPropagation();
    addToCart({
      id: product._id,
      name: product.name,
      price: `${Number(product.price).toLocaleString('vi-VN')}đ`,
      image: assetUrl(product.image),
      imageAlt: product.name
    });
    setToastMessage(`Đã thêm "${product.name}" vào giỏ hàng!`);
    setShowToast(true);
    logger.info('Added to cart:', product);
  };

  const handleProductOptions = (product, e) => {
    e.stopPropagation();
    logger.info('Navigating to product detail:', product);
    navigate(`/products/${product._id}`);
  };

  const handleRetry = () => {
    fetchProducts();
  };

  // Generate pagination numbers
  const getPaginationNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  return (
    <main className="flex-grow">
      <div ref={contentRef} className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-[#0e1b13] text-4xl font-black leading-tight mb-2">
            Sản Phẩm
          </h1>
          <p className="text-[#4e976b] text-base">
            Khám phá bộ sưu tập đồ uống phong phú từ Bang's Drinks
          </p>
        </div>

        {/* Search Results Header */}
        {searchQuery && (
          <div className="mb-6">
            <p className="text-[#0e1b13] text-lg">
              Kết quả tìm kiếm cho: <span className="font-bold">"{searchQuery}"</span>
            </p>
            <p className="text-[#4e976b] text-sm">
              Tìm thấy {totalProducts} sản phẩm
            </p>
          </div>
        )}

        {/* Category Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              onClick={() => handleCategoryClick(category.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                selectedCategory === category.id
                  ? 'bg-primary text-[#0e1b13]'
                  : 'bg-white text-[#0e1b13] border border-gray-200 hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined !text-lg">
                {category.icon}
              </span>
              <span>{category.name}</span>
            </button>
          ))}
        </div>

        {/* Stats and Sort Bar */}
        {!loading && !error && (
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 p-4 bg-white rounded-lg border border-gray-200">
            <div className="text-gray-600">
              <span className="font-semibold text-gray-900">{products.length}</span> sản phẩm 
              {totalProducts > products.length && (
                <span> trên tổng số <span className="font-semibold text-gray-900">{totalProducts}</span></span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-600 text-sm">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={handleSortChange}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-white"
              >
                {SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Loading State with Skeletons */}
        {loading && (
          <div ref={productsGridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array(ITEMS_PER_PAGE).fill(0).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="text-center py-20">
            <span className="material-symbols-outlined text-6xl text-red-400 mb-4">
              error
            </span>
            <p className="text-xl text-gray-600 mb-2">{error}</p>
            <button
              onClick={handleRetry}
              className="mt-4 px-6 py-3 bg-primary text-[#0e1b13] rounded-lg font-bold hover:bg-opacity-90 transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && products.length === 0 && (
          <div className="text-center py-20">
            <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">
              search_off
            </span>
            <p className="text-xl text-gray-600 mb-2">
              Không tìm thấy sản phẩm nào
            </p>
            {searchQuery && (
              <p className="text-gray-500">
                Thử tìm kiếm với từ khóa khác hoặc xem tất cả sản phẩm
              </p>
            )}
          </div>
        )}

        {/* Products Grid */}
        {!loading && !error && products.length > 0 && (
          <>
            <div ref={productsGridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {products.map((product) => (
                <div
                  key={product._id}
                  onClick={() => navigate(`/products/${product._id}`)}
                  className="flex flex-col bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer"
                >
                  {/* Product Image */}
                  <div className="relative aspect-square overflow-hidden bg-gray-100">
                    <img
                      src={assetUrl(product.image) || 'https://via.placeholder.com/400x400/E5E7EB/9CA3AF?text=No+Image'}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {!product.inStock && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="bg-red-500 text-white px-4 py-2 rounded-lg font-bold">
                          Hết hàng
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-[#0e1b13] font-bold text-lg mb-1">
                      {product.name}
                    </h3>
                    <p className="text-primary font-medium text-base mb-4">
                      {Number(product.price).toLocaleString('vi-VN')}đ
                    </p>

                    {/* Description (if available) */}
                    {product.description && (
                      <p className="text-[#4e976b] text-sm mb-4 line-clamp-2">
                        {product.description}
                      </p>
                    )}

                    {/* Add to Cart Button */}
                    <div className="mt-auto flex gap-2">
                      <button
                        onClick={(e) => handleAddToCart(product, e)}
                        disabled={!product.inStock}
                        className={`flex-1 flex items-center justify-center gap-2 rounded-lg h-10 px-4 text-sm font-bold transition-colors ${
                          product.inStock
                            ? 'bg-primary/20 text-[#0e1b13] hover:bg-primary/30'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <span>Thêm vào giỏ</span>
                      </button>
                      <button
                        onClick={(e) => handleProductOptions(product, e)}
                        disabled={!product.inStock}
                        className={`flex items-center justify-center rounded-lg h-10 w-10 transition-colors ${
                          product.inStock
                            ? 'bg-primary text-[#0e1b13] hover:bg-opacity-90'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <span className="material-symbols-outlined">tune</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                {/* Previous Button */}
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center w-10 h-10 rounded-lg border border-gray-300 hover:bg-primary/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>

                {/* Page Numbers */}
                {getPaginationNumbers().map((page, index) => (
                  page === '...' ? (
                    <span key={`ellipsis-${index}`} className="px-2 text-gray-400">...</span>
                  ) : (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`flex items-center justify-center w-10 h-10 rounded-lg font-medium text-sm transition-colors ${
                        currentPage === page
                          ? 'bg-primary text-[#0e1b13]'
                          : 'border border-gray-300 hover:bg-primary/10'
                      }`}
                    >
                      {page}
                    </button>
                  )
                ))}

                {/* Next Button */}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center w-10 h-10 rounded-lg border border-gray-300 hover:bg-primary/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            )}
          </>
        )}
        
        {/* Toast Not ification */}
        {showToast && (
          <Toast
            message={toastMessage}
            type="success"
            onClose={() => setShowToast(false)}
          />
        )}
      </div>
    </main>
  );
};

export default ProductsPage;
