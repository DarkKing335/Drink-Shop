import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { cartApi, authApi, assetUrl } from "../services/api";
import createLogger from "../utils/logger";
import { getNumericPrice } from "../utils/priceHelpers";
import Toast from "../components/Toast";

const logger = createLogger("CartContext");

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

const MAX_VISIBLE_NOTIFICATIONS = 3;

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Check if user is authenticated
  const isAuthenticated = authApi.isAuthenticated();

  // Cleanup cart items - ensure prices are numeric
  const cleanupCartItems = useCallback((items) => {
    return items.map((item) => ({
      ...item,
      price: getNumericPrice(item),
    }));
  }, []);

  // Load cart from localStorage
  const loadFromLocalStorage = useCallback(() => {
    try {
      const savedCart = localStorage.getItem("cart");
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        // Fix image URLs when loading from localStorage
        const fixedCart = parsedCart.map(item => ({
          ...item,
          image: assetUrl(item.image) || item.image
        }));
        const cleanedCart = cleanupCartItems(fixedCart);
        setCartItems(cleanedCart);
        logger.info(
          "Cart loaded from localStorage:",
          cleanedCart.length,
          "items"
        );
      }
    } catch (error) {
      logger.error("Failed to load cart from localStorage:", error);
      setCartItems([]);
    }
  }, [cleanupCartItems]);

  // Initialize cart - fetch from backend if authenticated, otherwise from localStorage
  useEffect(() => {
    const initializeCart = async () => {
      if (isAuthenticated) {
        // Fetch cart from backend for authenticated users
        try {
          setLoading(true);
          const response = await cartApi.getCart();
          if (response.success && response.data) {
            // Transform backend cart format to frontend format
            const backendItems = response.data.items || [];
            const transformedItems = backendItems.map((item) => ({
              id: item.productId?._id || item.productId,
              name: item.productId?.name || item.name || "Product",
              price: item.productId?.price || item.price || 0,
              image: assetUrl(item.productId?.image) || assetUrl(item.image) || item.productId?.image || item.image,
              imageAlt: item.productId?.name || item.name,
              quantity: item.quantity,
              // Store customization options
              size: item.size,
              toppings: item.toppings,
              sugar: item.sugar,
              ice: item.ice,
              _itemId: item._id, // Backend item ID for updates/deletes
            }));
            setCartItems(transformedItems);
            logger.info(
              "Cart loaded from backend:",
              transformedItems.length,
              "items"
            );
          }
        } catch (error) {
          logger.error("Failed to load cart from backend:", error);
          // Fallback to localStorage if backend fails
          loadFromLocalStorage();
        } finally {
          setLoading(false);
        }
      } else {
        // Load from localStorage for guest users
        loadFromLocalStorage();
      }
      setInitialized(true);
    };

    initializeCart();
  }, [isAuthenticated, loadFromLocalStorage]);

  // Save cart to localStorage whenever it changes (for guest users or as backup)
  useEffect(() => {
    if (initialized) {
      localStorage.setItem("cart", JSON.stringify(cartItems));
    }
  }, [cartItems, initialized]);

  const showNotification = useCallback((productName, type = "success") => {
    const newNotification = {
      id: Date.now() + Math.random(),
      message:
        type === "success"
          ? `Đã thêm "${productName}" vào giỏ hàng!`
          : `Lỗi: ${productName}`,
      type,
    };

    setNotifications((prev) => {
      if (prev.length >= MAX_VISIBLE_NOTIFICATIONS) {
        return [...prev.slice(1), newNotification];
      }
      return [...prev, newNotification];
    });
  }, []);

  const handleNotificationClose = useCallback((id) => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id)
    );
  }, []);

  const addToCart = useCallback(
    async (product) => {
      const {
        id,
        name,
        price,
        image,
        imageAlt,
        size,
        toppings,
        sugar,
        ice,
        quantity: productQuantity,
      } = product;

      // Optimistically update UI
      setCartItems((prevItems) => {
        // Normalize undefined values to default strings for comparison
        const normalizedSize = size || "medium";
        const normalizedSugar = sugar || "normal";
        const normalizedIce = ice || "normal";
        const normalizedToppings = toppings || [];

        // Find existing item with same ID AND same customization options
        const existingItem = prevItems.find(
          (item) =>
            item.id === id &&
            (item.size || "medium") === normalizedSize &&
            (item.sugar || "normal") === normalizedSugar &&
            (item.ice || "normal") === normalizedIce &&
            JSON.stringify(item.toppings || []) ===
              JSON.stringify(normalizedToppings)
        );

        if (existingItem) {
          // Same product with same customizations - increase quantity
          return prevItems.map((item) =>
            item === existingItem
              ? {
                  ...item,
                  quantity: item.quantity + (productQuantity || 1),
                  price: getNumericPrice(product), // Ensure price is updated correctly
                }
              : item
          );
        } else {
          // Different product OR same product with different customizations - add as new item
          // Generate unique cart item ID
          const cartItemId = `${id}_${normalizedSize}_${normalizedSugar}_${normalizedIce}`;
          return [
            ...prevItems,
            {
              id,
              cartItemId,
              name,
              price: getNumericPrice(product), // Ensure numeric price
              image,
              imageAlt,
              quantity: productQuantity || 1,
              size: normalizedSize,
              sugar: normalizedSugar,
              ice: normalizedIce,
              toppings: normalizedToppings,
            },
          ];
        }
      });

      showNotification(name);
      logger.info("Added to cart:", name);

      // Sync to backend if authenticated
      if (isAuthenticated) {
        try {
          await cartApi.addToCart(id, product.quantity || 1, {
            size,
            toppings,
            sugar,
            ice,
          });
          logger.info("Cart synced to backend");
        } catch (error) {
          logger.error("Failed to sync cart to backend:", error);
          // Don't show error notification - user already saw success
          // Backend sync is supplementary, optimistic update is primary
        }
      }
    },
    [showNotification, isAuthenticated]
  );

  const removeFromCart = useCallback(
    async (cartItemId) => {
      const item = cartItems.find((i) => i.cartItemId === cartItemId);

      // Optimistically update UI
      setCartItems((prevItems) =>
        prevItems.filter((item) => item.cartItemId !== cartItemId)
      );
      logger.info("Removed from cart:", cartItemId);

      // Sync to backend if authenticated
      if (isAuthenticated && item?._itemId) {
        try {
          await cartApi.removeCartItem(item._itemId);
          logger.info("Cart item removed from backend");
        } catch (error) {
          logger.error("Failed to remove item from backend:", error);
          // Don't revert - keep the optimistic update
        }
      }
    },
    [cartItems, isAuthenticated]
  );

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      if (quantity <= 0) {
        removeFromCart(cartItemId);
        return;
      }

      const item = cartItems.find((i) => i.cartItemId === cartItemId);

      // Optimistically update UI
      setCartItems((prevItems) =>
        prevItems.map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity } : item
        )
      );

      // Sync to backend if authenticated
      if (isAuthenticated && item?._itemId) {
        try {
          await cartApi.updateCartItem(item._itemId, quantity);
          logger.info("Cart quantity updated in backend");
        } catch (error) {
          logger.error("Failed to update quantity in backend:", error);
          // Don't revert - keep the optimistic update
        }
      }
    },
    [cartItems, isAuthenticated, removeFromCart]
  );

  const clearCart = useCallback(async () => {
    // Optimistically update UI
    setCartItems([]);
    logger.info("Cart cleared");

    // Sync to backend if authenticated
    if (isAuthenticated) {
      try {
        await cartApi.clearCart();
        logger.info("Cart cleared in backend");
      } catch (error) {
        logger.error("Failed to clear cart in backend:", error);
      }
    }
  }, [isAuthenticated]);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((total, item) => {
      const price =
        typeof item.price === "string"
          ? parseFloat(item.price.replace(/[^\d]/g, ""))
          : item.price;
      return total + price * item.quantity;
    }, 0);
  }, [cartItems]);

  const getCartCount = useCallback(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
    isOpen,
    setIsOpen,
    loading,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      {notifications.map((notification, index) => (
        <Toast
          key={notification.id}
          message={notification.message}
          type={notification.type}
          index={index}
          onClose={() => handleNotificationClose(notification.id)}
        />
      ))}
    </CartContext.Provider>
  );
};
