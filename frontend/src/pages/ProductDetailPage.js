import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { productsApi, assetUrl } from "../services/api";
import ProductCard from "../components/ProductCard";
import createLogger from "../utils/logger";
import { useCart } from "../context/CartContext";
import { useFadeIn, useStaggerAnimation } from "../hooks/useGsapAnimation";
import { getNumericPrice } from "../utils/priceHelpers";

const logger = createLogger("ProductDetailPage");

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  // State management
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const addToCartTimeoutRef = useRef(null);

  // Animation refs
  const contentRef = useFadeIn(0.6);
  const relatedRef = useStaggerAnimation(0.1, 0.4);

  // Product options state
  const [selectedSize, setSelectedSize] = useState("medium");
  const [selectedSugar, setSelectedSugar] = useState("normal");
  const [selectedIce, setSelectedIce] = useState("normal");
  const [quantity, setQuantity] = useState(1);

  // Category display names
  const categoryNames = {
    coffee: "Cà Phê",
    "milk-tea": "Trà Sữa",
    juice: "Nước Ép",
    smoothie: "Đá Xay",
    tea: "Trà",
    other: "Khác",
  };

  // Fetch product data
  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await productsApi.getProductById(id);

        if (response.success && response.data) {
          setProduct(response.data);
          logger.info("Product loaded:", response.data);

          // Fetch related products from same category
          if (response.data.category) {
            try {
              const relatedResponse = await productsApi.getProducts({
                category: response.data.category,
                limit: 8,
              });

              if (relatedResponse.success) {
                // Filter out current product and limit to 4
                const filtered = relatedResponse.data
                  .filter((p) => p._id !== id)
                  .slice(0, 4);
                setRelatedProducts(filtered);
              }
            } catch (relError) {
              logger.warn("Failed to fetch related products:", relError);
              // Don't fail the whole page if related products fail
            }
          }
        } else {
          setError("Product not found");
          logger.error("Product not found:", id);
        }
      } catch (error) {
        logger.error("Failed to fetch product:", error);
        setError(error.response?.data?.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // Handle quantity changes
  const handleQuantityChange = (delta) => {
    setQuantity(Math.max(1, Math.min(99, quantity + delta)));
  };

  // Calculate total price with customizations
  const calculatePrice = useCallback(() => {
    if (!product) return 0;
    let price = getNumericPrice(product);

    // Add size price modifier
    if (selectedSize === "large") {
      price += 10000;
    }

    return price * quantity;
  }, [product, selectedSize, quantity]);

  // Debounced add to cart
  const handleAddToCart = useCallback(() => {
    if (!product || isAdding || !product.inStock) return;

    // Clear any existing timeout
    if (addToCartTimeoutRef.current) {
      clearTimeout(addToCartTimeoutRef.current);
    }

    setIsAdding(true);

    // Calculate price with size modifier
    let basePrice = getNumericPrice(product);
    let finalPrice = basePrice;
    if (selectedSize === "large") {
      finalPrice += 10000;
    }

    const cartItem = {
      id: product._id,
      name: product.name,
      price: finalPrice, // Numeric price with size modifier
      image: assetUrl(product.image),
      imageAlt: product.name,
      quantity,
      category: product.category,
      size: selectedSize,
      sugar: selectedSugar,
      ice: selectedIce,
    };

    addToCart(cartItem);
    logger.info("Added to cart with customizations:", cartItem);

    // Reset adding state after animation
    addToCartTimeoutRef.current = setTimeout(() => {
      setIsAdding(false);
    }, 1000);
  }, [
    product,
    quantity,
    selectedSize,
    selectedSugar,
    selectedIce,
    isAdding,
    addToCart,
  ]);

  // Retry loading product
  const handleRetry = () => {
    window.location.reload();
  };

  // LOADING STATE
  if (loading) {
    return (
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-8 space-y-8">
          {/* Skeleton Loader */}
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-300 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="aspect-square bg-gray-300 rounded-xl"></div>
              <div className="space-y-4">
                <div className="h-10 bg-gray-300 rounded w-3/4"></div>
                <div className="h-8 bg-gray-300 rounded w-1/4"></div>
                <div className="h-20 bg-gray-300 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ERROR STATE
  if (error || !product) {
    return (
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-20">
          <div className="flex flex-col items-center justify-center gap-6">
            <span className="material-symbols-outlined text-8xl text-gray-400">
              error
            </span>
            <h1 className="text-2xl font-bold text-gray-800">
              {error || "Không tìm thấy sản phẩm"}
            </h1>
            <p className="text-gray-600">
              Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.
            </p>
            <div className="flex gap-4">
              <button
                onClick={handleRetry}
                className="px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90 transition-colors"
              >
                Thử lại
              </button>
              <Link
                to="/products"
                className="px-6 py-3 bg-gray-200 text-gray-800 font-bold rounded-lg hover:bg-gray-300 transition-colors"
              >
                Quay lại danh sách
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // SUCCESS STATE
  return (
    <main className="flex-grow">
      <div ref={contentRef} className="container mx-auto px-4 py-8 space-y-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-sm">
          <Link to="/" className="text-primary hover:underline">
            Trang chủ
          </Link>
          <span className="text-gray-400">/</span>
          <Link to="/products" className="text-primary hover:underline">
            Sản phẩm
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-600">{product.name}</span>
        </nav>

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-primary hover:underline font-medium"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          <span>Quay lại</span>
        </button>

        {/* Product Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Product Image with Badges */}
          <div className="relative flex items-center justify-center">
            <img
              className="w-full max-w-md h-auto object-cover rounded-xl shadow-lg"
              src={
                assetUrl(product.image) || "https://via.placeholder.com/400x400"
              }
              alt={product.name}
            />

            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {/* Featured Badge */}
              {product.featured && (
                <span className="bg-yellow-500 text-white text-xs font-bold px-3 py-1.5 rounded-md shadow-lg flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">
                    star
                  </span>
                  Nổi bật
                </span>
              )}

              {/* Category Badge */}
              {product.category && (
                <span className="bg-[#0e1b13]/90 text-white text-xs font-medium px-3 py-1.5 rounded-md backdrop-blur-sm shadow-lg">
                  {categoryNames[product.category] || product.category}
                </span>
              )}
            </div>

            {/* Stock Status Badge */}
            <div className="absolute top-4 right-4">
              {product.inStock ? (
                <span className="bg-green-600 text-white text-sm font-bold px-4 py-2 rounded-md shadow-lg">
                  Còn hàng
                </span>
              ) : (
                <span className="bg-red-600 text-white text-sm font-bold px-4 py-2 rounded-md shadow-lg">
                  Hết hàng
                </span>
              )}
            </div>
          </div>

          {/* Product Info & Options */}
          <div className="flex flex-col gap-6">
            {/* Product Header */}
            <div>
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-[#0e1b13] text-4xl font-bold leading-tight tracking-[-0.033em]">
                  {product.name}
                </h1>
                {selectedSize === "large" && (
                  <span className="bg-primary text-[#0e1b13] text-sm font-bold px-3 py-1 rounded-full shadow-md">
                    Size Lớn
                  </span>
                )}
              </div>
              <p className="text-4xl font-bold text-primary">
                {calculatePrice().toLocaleString("vi-VN")}đ
              </p>
            </div>

            {/* Description */}
            <p className="text-[#0e1b13]/80 text-base leading-relaxed">
              {product.description ||
                "Sự kết hợp hoàn hảo giữa nguyên liệu tươi ngon và công thức đặc biệt, mang đến trải nghiệm thưởng thức tuyệt vời."}
            </p>

            {/* Divider */}
            <div className="border-t border-primary/20"></div>

            {/* Customization Options */}
            <div className="space-y-5">
              {/* Size Selection */}
              <div className="space-y-2">
                <label className="text-[#0e1b13] font-semibold text-sm">
                  Kích cỡ
                </label>
                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedSize("medium")}
                    className={`flex-1 rounded-lg h-11 px-4 text-sm font-bold transition-all ${
                      selectedSize === "medium"
                        ? "bg-primary text-[#0e1b13] border-2 border-primary shadow-md scale-105"
                        : "bg-transparent text-[#0e1b13] border-2 border-gray-300 hover:border-primary/50 hover:bg-primary/10"
                    }`}
                  >
                    Vừa
                  </button>
                  <button
                    onClick={() => setSelectedSize("large")}
                    className={`flex-1 rounded-lg h-11 px-4 text-sm font-bold transition-all ${
                      selectedSize === "large"
                        ? "bg-primary text-[#0e1b13] border-2 border-primary shadow-md scale-105"
                        : "bg-transparent text-[#0e1b13] border-2 border-gray-300 hover:border-primary/50 hover:bg-primary/10"
                    }`}
                  >
                    Lớn <span className="text-xs">(+10.000đ)</span>
                  </button>
                </div>
              </div>

              {/* Sugar Level */}
              <div className="space-y-2">
                <label className="text-[#0e1b13] font-semibold text-sm">
                  Mức đường
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["low", "normal", "high"].map((level) => (
                    <button
                      key={level}
                      onClick={() => setSelectedSugar(level)}
                      className={`rounded-lg h-11 px-3 text-sm font-bold transition-all ${
                        selectedSugar === level
                          ? "bg-primary text-[#0e1b13] border-2 border-primary shadow-md scale-105"
                          : "bg-transparent text-[#0e1b13] border-2 border-gray-300 hover:border-primary/50 hover:bg-primary/10"
                      }`}
                    >
                      {level === "low"
                        ? "Ít ngọt"
                        : level === "normal"
                        ? "Ngọt vừa"
                        : "Ngọt nhiều"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ice Level */}
              <div className="space-y-2">
                <label className="text-[#0e1b13] font-semibold text-sm">
                  Mức đá
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["low", "normal", "high"].map((level) => (
                    <button
                      key={level}
                      onClick={() => setSelectedIce(level)}
                      className={`rounded-lg h-11 px-3 text-sm font-bold transition-all ${
                        selectedIce === level
                          ? "bg-primary text-[#0e1b13] border-2 border-primary shadow-md scale-105"
                          : "bg-transparent text-[#0e1b13] border-2 border-gray-300 hover:border-primary/50 hover:bg-primary/10"
                      }`}
                    >
                      {level === "low"
                        ? "Ít đá"
                        : level === "normal"
                        ? "Đá vừa"
                        : "Đá nhiều"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-primary/20"></div>

            {/* Quantity & Add to Cart */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              {/* Quantity Selector */}
              <div className="flex items-center rounded-lg border-2 border-gray-300 w-full sm:w-auto">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                  className="px-4 py-3 text-xl font-bold hover:bg-primary/20 rounded-l-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="px-6 py-3 font-bold text-lg min-w-[60px] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => handleQuantityChange(1)}
                  disabled={quantity >= 99}
                  className="px-4 py-3 text-xl font-bold hover:bg-primary/20 rounded-r-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>

              {/* Add to Cart Button */}
              <button
                onClick={handleAddToCart}
                disabled={!product.inStock || isAdding}
                className={`flex-1 flex items-center justify-center gap-2 rounded-lg h-14 px-6 text-base font-bold transition-all ${
                  !product.inStock
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : isAdding
                    ? "bg-green-600 text-white shadow-lg scale-95"
                    : "bg-primary text-[#0e1b13] hover:bg-opacity-90 hover:shadow-lg"
                }`}
              >
                {isAdding ? (
                  <>
                    <span className="material-symbols-outlined animate-bounce">
                      check_circle
                    </span>
                    <span>Đã thêm vào giỏ!</span>
                  </>
                ) : !product.inStock ? (
                  <span>Hết hàng</span>
                ) : (
                  <>
                    <span className="material-symbols-outlined">
                      shopping_cart
                    </span>
                    <span>
                      Thêm - {calculatePrice().toLocaleString("vi-VN")}đ
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Product Metadata */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Danh mục:</span>
                <span className="font-semibold">
                  {categoryNames[product.category] || "Khác"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Trạng thái:</span>
                <span
                  className={`font-semibold ${
                    product.inStock ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {product.inStock ? "Còn hàng" : "Hết hàng"}
                </span>
              </div>
              {product.featured && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Đặc biệt:</span>
                  <span className="font-semibold text-yellow-600 flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">
                      star
                    </span>
                    Sản phẩm nổi bật
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="pt-8">
            <h2 className="text-[#0e1b13] text-2xl font-bold leading-tight tracking-[-0.015em] pb-6 border-b border-primary/20 mb-6">
              Có thể bạn sẽ thích
            </h2>
            <div
              ref={relatedRef}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {relatedProducts.map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct._id}
                  id={relatedProduct._id}
                  name={relatedProduct.name}
                  description={relatedProduct.description}
                  price={`${Number(relatedProduct.price).toLocaleString(
                    "vi-VN"
                  )}đ`}
                  rawPrice={relatedProduct.price}
                  image={assetUrl(relatedProduct.image)}
                  imageAlt={relatedProduct.name}
                  category={relatedProduct.category}
                  inStock={relatedProduct.inStock}
                  featured={relatedProduct.featured}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};

export default ProductDetailPage;
