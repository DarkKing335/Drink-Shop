import React, { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

const ProductCard = ({
  id,
  name,
  description,
  price,
  rawPrice,
  image,
  imageAlt,
  category,
  inStock = true,
  featured = false,
}) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [imageError, setImageError] = useState(false);
  const addToCartTimeoutRef = useRef(null);

  const handleClick = () => {
    navigate(`/products/${id}`);
  };

  // Handle image loading error
  const handleImageError = () => {
    setImageError(true);
  };

  // Use actual image or simple placeholder (no random images)
  const displayImage = image || 'https://via.placeholder.com/400x400/E5E7EB/9CA3AF?text=No+Image';

  // Debounced add to cart to prevent rapid clicks
  const handleAddToCart = useCallback(
    (e) => {
      e.stopPropagation();

      // Prevent adding if out of stock or already adding
      if (!inStock || isAdding) return;

      // Clear any existing timeout
      if (addToCartTimeoutRef.current) {
        clearTimeout(addToCartTimeoutRef.current);
      }

      setIsAdding(true);

      // Add to cart immediately - use rawPrice (numeric) not formatted price string
      addToCart({
        id,
        name,
        price: rawPrice || price, // Use numeric rawPrice, fallback to price if not available
        image,
        imageAlt,
        category,
      });

      // Reset adding state after animation completes
      addToCartTimeoutRef.current = setTimeout(() => {
        setIsAdding(false);
      }, 500);
    },
    [
      id,
      name,
      price,
      rawPrice,
      image,
      imageAlt,
      category,
      inStock,
      isAdding,
      addToCart,
    ]
  );

  const handleCustomize = (e) => {
    e.stopPropagation();
    navigate(`/products/${id}`);
  };

  // Category display names
  const categoryNames = {
    coffee: "Cà Phê",
    "milk-tea": "Trà Sữa",
    juice: "Nước Ép",
    smoothie: "Đá Xay",
    tea: "Trà",
    other: "Khác",
  };

  return (
    <div
      className={`flex h-full flex-1 flex-col gap-4 rounded-lg bg-background-light shadow-[0_2px_8px_rgba(0,0,0,0.05)] min-w-60 cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-300 ${
        !inStock ? "opacity-75" : ""
      }`}
      onClick={handleClick}
    >
      {/* Product Image */}
      <div className="relative w-full aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
        <img
          src={displayImage}
          alt={imageAlt || name}
          className="w-full h-full object-cover"
          onError={handleImageError}
          loading="lazy"
        />

        {/* Badges Container */}
        <div className="absolute top-2 left-2 flex flex-col gap-2">
          {/* Featured Badge */}
          {featured && (
            <span className="bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-md shadow-md flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">star</span>
              Nổi bật
            </span>
          )}

          {/* Category Badge */}
          {category && (
            <span className="bg-[#0e1b13]/80 text-white text-xs font-medium px-2 py-1 rounded-md backdrop-blur-sm">
              {categoryNames[category] || category}
            </span>
          )}
        </div>

        {/* Stock Status Badge */}
        <div className="absolute top-2 right-2">
          {!inStock && (
            <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-md shadow-md">
              Hết hàng
            </span>
          )}
          {inStock && (
            <span className="bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-md shadow-md">
              Còn hàng
            </span>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-1 justify-between p-4 pt-0 gap-4">
        <div>
          <p className="text-[#0e1b13] text-base font-medium leading-normal line-clamp-2">
            {name}
          </p>
          {description && (
            <p className="text-gray-600 text-sm leading-normal mt-1 line-clamp-2">
              {description}
            </p>
          )}
          <p className="text-[#4e976b] text-sm font-bold leading-normal mt-2">
            {price}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleAddToCart}
            disabled={!inStock || isAdding}
            className={`flex flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 text-sm font-bold leading-normal tracking-[0.015em] transition-all ${
              !inStock
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : isAdding
                ? "bg-green-600 text-white scale-95"
                : "bg-primary/20 text-[#0e1b13] hover:bg-primary/30"
            }`}
          >
            <span className="truncate flex items-center gap-1">
              {isAdding ? (
                <>
                  <span className="material-symbols-outlined text-sm animate-bounce">
                    check_circle
                  </span>
                  Đã thêm!
                </>
              ) : (
                "Thêm vào giỏ"
              )}
            </span>
          </button>
          <button
            onClick={handleCustomize}
            className="flex cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-2.5 bg-primary text-[#0e1b13] hover:bg-opacity-90 transition-colors"
            title="Tùy chỉnh sản phẩm"
          >
            <span className="material-symbols-outlined">tune</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
