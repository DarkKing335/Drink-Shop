/**
 * Price helper utilities to safely handle price values
 * across the application and prevent NaN errors
 */

/**
 * Safely get numeric price from cart item or product
 * Handles multiple price formats and fallbacks
 * 
 * @param {Object} item - Cart item or product object
 * @returns {number} Numeric price (always a valid number, min 0)
 */
export const getNumericPrice = (item) => {
  // Check if price is already a number
  if (typeof item.price === 'number' && !isNaN(item.price)) {
    return item.price;
  }
  
  // Try rawPrice (common fallback)
  if (item.rawPrice && typeof item.rawPrice === 'number' && !isNaN(item.rawPrice)) {
    return item.rawPrice;
  }
  
  // Try parsing string price (e.g., "50.000đ" or "50000")
  if (typeof item.price === 'string') {
    // Remove all non-numeric characters
    const cleaned = item.price.replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    
    if (!isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  
  // Try parsing rawPrice if it's a string
  if (typeof item.rawPrice === 'string') {
    const cleaned = item.rawPrice.replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    
    if (!isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  
  // Fallback: log error and return 0
  console.error('[priceHelpers] Invalid price for item:', item);
  console.error('[priceHelpers] Price type:', typeof item.price, 'Value:', item.price);
  console.error('[priceHelpers] RawPrice type:', typeof item.rawPrice, 'Value:', item.rawPrice);
  
  return 0;
};

/**
 * Format numeric price for display in Vietnamese format
 * 
 * @param {number} price - Numeric price
 * @returns {string} Formatted price with đ suffix (e.g., "50.000đ")
 */
export const formatPrice = (price) => {
  const numPrice = typeof price === 'number' && !isNaN(price) ? price : 0;
  return numPrice.toLocaleString('vi-VN') + 'đ';
};

/**
 * Calculate total price for cart item (price × quantity)
 * 
 * @param {Object} item - Cart item with price and quantity
 * @returns {number} Total price
 */
export const calculateItemTotal = (item) => {
  const price = getNumericPrice(item);
  const quantity = typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1;
  return price * quantity;
};

/**
 * Clean cart item to ensure price is numeric
 * Useful for migrating old localStorage data
 * 
 * @param {Object} item - Cart item (may have string price)
 * @returns {Object} Cart item with numeric price
 */
export const cleanCartItem = (item) => {
  return {
    ...item,
    price: getNumericPrice(item),
  };
};
