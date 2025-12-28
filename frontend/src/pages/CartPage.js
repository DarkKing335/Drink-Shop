import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assetUrl, promotionsApi } from '../services/api';
import createLogger from '../utils/logger';
import { useFadeIn, useStaggerAnimation } from '../hooks/useGsapAnimation';
import { useCart } from '../context/CartContext';
import Toast from '../components/Toast';
import { getNumericPrice, formatPrice, calculateItemTotal } from '../utils/priceHelpers';

const logger = createLogger('CartPage');

const CartPage = () => {
  const navigate = useNavigate();
  const { cartItems, removeFromCart, updateQuantity, clearCart, getCartTotal } = useCart();
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  
  const cartItemsRef = useStaggerAnimation(0.1, 0.4);
  const summaryRef = useFadeIn(0.6, 0.2);

  const handleQuantityChange = (cartItemId, delta) => {
    const item = cartItems.find(i => i.cartItemId === cartItemId);
    const newQuantity = Math.max(1, item.quantity + delta);
    updateQuantity(cartItemId, newQuantity);
    logger.info('Quantity updated:', cartItemId, newQuantity);
  };

  const handleRemoveItem = (cartItemId) => {
    removeFromCart(cartItemId);
    setToastMessage('Đã xóa sản phẩm khỏi giỏ hàng!');
    setToastType('success');
    setShowToast(true);
    logger.info('Item removed:', cartItemId);
  };
  
  const handleClearCart = () => {
    if (window.confirm('Bạn có chắc muốn xóa toàn bộ giỏ hàng?')) {
      clearCart();
      setToastMessage('Đã xóa toàn bộ giỏ hàng!');
      setToastType('success');
      setShowToast(true);
      logger.info('Cart cleared');
    }
  };


  const handleApplyPromo = async () => {
    if (promoCode.trim() === '') {
      setToastMessage('Vui lòng nhập mã giảm giá!');
      setToastType('error');
      setShowToast(true);
      return;
    }

    try {
      const subtotal = calculateSubtotal();
      const response = await promotionsApi.validatePromotion(promoCode, subtotal);
      
      if (response.success && response.data) {
        const promotion = response.data;
        
        // Calculate discount based on type
        if (promotion.discountType === 'percentage') {
          const discountValue = promotion.discount / 100; // Convert to decimal
          setDiscount(discountValue);
        } else if (promotion.discountType === 'fixed') {
          // For fixed discount, we'll store the amount differently
          // This would need more complex handling in calculateTotal
          setDiscount(promotion.discount / calculateSubtotal()); // Approximate percentage
        }
        
        setToastMessage(`Áp dụng mã giảm giá thành công! Giảm ${formatPrice(promotion.discount)}${promotion.discountType === 'percentage' ? '%' : ''}`);
        setToastType('success');
        setShowToast(true);
        logger.info('Promo code applied:', promotion);
      } else {
        setToastMessage(response.message || 'Mã giảm giá không hợp lệ!');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error) {
      logger.error('Promo validation error:', error);
      const errorMessage = error.response?.data?.message || 'Mã giảm giá không hợp lệ!';
      setToastMessage(errorMessage);
      setToastType('error');
      setShowToast(true);
    }
  };



  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const calculateShipping = () => {
    const subtotal = calculateSubtotal();
    return subtotal >= 100000 ? 0 : 15000; // Free shipping over 100k
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const shipping = calculateShipping();
    const discountAmount = subtotal * discount;
    return subtotal + shipping - discountAmount;
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      setToastMessage('Giỏ hàng trống!');
      setToastType('error');
      setShowToast(true);
      return;
    }
    navigate('/checkout');
  };

  if (cartItems.length === 0) {
    return (
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-16 text-center">
          <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">
            shopping_cart
          </span>
          <h1 className="text-2xl font-bold mb-4 text-[#0e1b13]">
            Giỏ hàng trống
          </h1>
          <p className="text-gray-600 mb-6">
            Bạn chưa có sản phẩm nào trong giỏ hàng
          </p>
          <Link
            to="/products"
            className="inline-flex items-center justify-center px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90 transition-colors"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-grow">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 text-[#0e1b13]">
          Giỏ hàng của bạn
          {cartItems.length > 0 && (
            <button
              onClick={handleClearCart}
              className="ml-4 text-sm font-normal text-red-500 hover:text-red-700 transition-colors"
            >
              Xóa tất cả
            </button>
          )}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
            {/* Table Header - Desktop only */}
            <div className="hidden md:grid grid-cols-6 gap-4 items-center pb-4 border-b border-primary/20 text-sm font-semibold text-[#4e976b]">
              <div className="col-span-3">Sản phẩm</div>
              <div className="text-center">Số lượng</div>
              <div className="text-right">Giá</div>
              <div className="text-right">Tổng</div>
            </div>

            {/* Cart Items List */}
            <div ref={cartItemsRef}>
              {cartItems.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 md:grid-cols-6 gap-4 items-center py-6 border-b border-primary/20 last:border-b-0"
              >
                {/* Product Info */}
                <div className="col-span-3 flex items-center gap-4">
                  <img
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-lg"
                    src={item.image}
                  />
                  <div>
                    <p className="font-semibold text-[#0e1b13]">
                      {item.name}
                      {item.size === 'large' && (
                        <span className="ml-2 text-sm font-bold text-primary">(L)</span>
                      )}
                    </p>
                    <button
                      onClick={() => handleRemoveItem(item.cartItemId)}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <span className="material-symbols-outlined !text-base">delete</span>
                      Xóa
                    </button>
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center justify-center">
                  <div className="flex items-center border border-primary/30 rounded-lg">
                    <button
                      onClick={() => handleQuantityChange(item.cartItemId, -1)}
                      className="px-2 py-1 text-lg font-bold text-[#0e1b13] hover:bg-primary/10 transition-colors"
                    >
                      -
                    </button>
                    <input
                      className="w-10 text-center bg-transparent border-none focus:ring-0 text-[#0e1b13]"
                      type="text"
                      value={item.quantity}
                      readOnly
                    />
                    <button
                      onClick={() => handleQuantityChange(item.cartItemId, 1)}
                      className="px-2 py-1 text-lg font-bold text-[#0e1b13] hover:bg-primary/10 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Price */}
                <div className="text-right text-sm text-[#4e976b]">
                  <span className="md:hidden">Giá: </span>
                  {formatPrice(getNumericPrice(item))}
                </div>

                {/* Total */}
                <div className="text-right font-semibold text-[#0e1b13]">
                  <span className="md:hidden">Tổng: </span>
                  {formatPrice(calculateItemTotal(item))}
                </div>
              </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div ref={summaryRef} className="lg:col-span-1 bg-white p-6 rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.05)] space-y-6 sticky top-24">
            <h2 className="text-xl font-bold text-[#0e1b13]">
              Tổng cộng
            </h2>

            <div className="space-y-3 border-b border-primary/20 pb-4">
              <div className="flex justify-between text-sm text-[#4e976b]">
                <span>Tạm tính</span>
                <span>{formatPrice(calculateSubtotal())}</span>
              </div>
              <div className="flex justify-between text-sm text-[#4e976b]">
                <span>Phí vận chuyển</span>
                <span>{formatPrice(calculateShipping())}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-red-600">
                  <span>Giảm giá</span>
                  <span>-{formatPrice(calculateSubtotal() * discount)}</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between pt-4">
              <p className="text-xl font-bold text-[#0e1b13]">Tổng cộng</p>
              <p className="text-3xl font-extrabold text-primary">
                {formatPrice(calculateTotal())}
              </p>
            </div>

            {/* Promo Code */}
            <div className="space-y-2">
              <label
                className="text-sm font-medium text-[#4e976b]"
                htmlFor="promo-code"
              >
                Mã giảm giá
              </label>
              <div className="flex gap-2">
                <input
                  className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-primary/30 bg-transparent h-10 placeholder:text-[#4e976b]/70 px-3 text-sm font-normal leading-normal"
                  id="promo-code"
                  placeholder="Nhập mã giảm giá"
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
                <button
                  onClick={handleApplyPromo}
                  className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary/20 text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary/30 transition-colors"
                >
                  Áp dụng
                </button>
              </div>
            </div>

            {/* Checkout Button */}
            <button
              onClick={handleCheckout}
              className="w-full flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-5 bg-primary text-[#0e1b13] text-base font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors"
            >
              <span className="truncate">Tiến hành thanh toán</span>
            </button>

            <Link
              to="/products"
              className="block text-center text-sm text-primary hover:underline"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
        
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

export default CartPage;
