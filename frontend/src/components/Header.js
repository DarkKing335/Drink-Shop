import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { authApi, productsApi } from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../hooks/useAuth";

const Header = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const isAuthenticated = authApi.isAuthenticated();
  const { getCartCount } = useCart();
  const { user, isStaff } = useAuth();
  const cartCount = getCartCount();

  // Extensive debug logging
  useEffect(() => {
    console.log("═══════════════════════════════");
    console.log("📍 [Header] Component rendered");
    console.log("👤 [Header] User from useAuth:", user);
    console.log("👔 [Header] User role:", user?.role);
    console.log("🔧 [Header] isStaff() result:", isStaff());
    console.log("🔐 [Header] isAuthenticated:", isAuthenticated);
    console.log("═══════════════════════════════");
  }, [user, isStaff, isAuthenticated]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSuggestionsOpen(false);
      }
    };

    if (isDropdownOpen || isSuggestionsOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen, isSuggestionsOpen]);

  // Debounced function to fetch suggestions
  const fetchSuggestions = useCallback(async (query) => {
    if (query.length < 2) {
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      return;
    }
    try {
      const response = await productsApi.searchProducts(query);
      if (response.success && response.data) {
        setSuggestions(response.data.slice(0, 5)); // Top 5 suggestions
        setIsSuggestionsOpen(true);
      } else {
        setSuggestions([]);
        setIsSuggestionsOpen(false);
      }
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
      setSuggestions([]);
      setIsSuggestionsOpen(false);
    }
  }, []);

  // Debounce fetch suggestions
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchSuggestions(searchQuery);
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchQuery, fetchSuggestions]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
      setIsSuggestionsOpen(false);
    }
  };

  const handleSuggestionClick = (product) => {
    navigate(`/products/${product._id}`);
    setIsSuggestionsOpen(false);
    setSearchQuery("");
  };

  const handleLogout = () => {
    console.log("🚪 [Header] Logout clicked");
    setIsDropdownOpen(false);
    authApi.logout();
  };

  const handleDropdownItemClick = (path) => {
    console.log("🔗 [Header] Dropdown item clicked:", path);
    setIsDropdownOpen(false);
    navigate(path);
  };

  // Check if Management menu should show
  const shouldShowManagement = isStaff();
  console.log("🎯 [Header] Should show Management menu:", shouldShowManagement);

  return (
    <header className="sticky top-0 z-50 w-full bg-background-light/80 backdrop-blur-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between whitespace-nowrap border-b border-solid border-primary/20 py-3">
          {/* Logo and Navigation */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-4 text-primary">
              <div className="size-6 text-primary">
                <span className="material-symbols-outlined !text-3xl">
                  local_bar
                </span>
              </div>
              <h2 className="text-[#0e1b13] text-xl font-bold leading-tight tracking-[-0.015em]">
                Drinkify
              </h2>
            </Link>
            <nav className="hidden md:flex items-center gap-9">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  isActive
                    ? "text-primary font-bold text-sm leading-normal"
                    : "text-[#0e1b13] hover:text-primary text-sm font-medium leading-normal"
                }
              >
                Trang chủ
              </NavLink>
              <NavLink
                to="/products"
                className={({ isActive }) =>
                  isActive
                    ? "text-primary font-bold text-sm leading-normal"
                    : "text-[#0e1b13] hover:text-primary text-sm font-medium leading-normal"
                }
              >
                Sản phẩm
              </NavLink>
              <NavLink
                to="/promotions"
                className={({ isActive }) =>
                  isActive
                    ? "text-primary font-bold text-sm leading-normal"
                    : "text-[#0e1b13] hover:text-primary text-sm font-medium leading-normal"
                }
              >
                Khuyến mãi
              </NavLink>
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  isActive
                    ? "text-primary font-bold text-sm leading-normal"
                    : "text-[#0e1b13] hover:text-primary text-sm font-medium leading-normal"
                }
              >
                Về chúng tôi
              </NavLink>
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  isActive
                    ? "text-primary font-bold text-sm leading-normal"
                    : "text-[#0e1b13] hover:text-primary text-sm font-medium leading-normal"
                }
              >
                Liên hệ
              </NavLink>
            </nav>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-1 justify-end gap-4">
            {/* Search Bar */}
            <div className="relative hidden sm:flex" ref={searchRef}>
              <form
                onSubmit={handleSearch}
                className="flex flex-col min-w-40 !h-10 max-w-64"
              >
                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                  <div className="text-[#4e976b] flex border-none bg-primary/20 items-center justify-center pl-3 pr-2 rounded-l-lg border-r-0">
                    <span className="material-symbols-outlined">search</span>
                  </div>
                  <input
                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border-none bg-primary/20 h-full placeholder:text-[#4e976b] px-4 rounded-l-none border-l-0 pl-0 text-sm font-normal leading-normal"
                    placeholder="Tìm kiếm đồ uống..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </form>

              {/* Suggestions Dropdown */}
              {isSuggestionsOpen && suggestions.length > 0 && (
                <div className="absolute top-full mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50 max-h-64 overflow-y-auto">
                  {suggestions.map((product) => (
                    <button
                      key={product._id}
                      onClick={() => handleSuggestionClick(product)}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-[#0e1b13] hover:bg-primary/10 transition-colors"
                    >
                      {product.image && (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-8 h-8 object-cover rounded"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {product.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {product.description}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-primary">
                        {product.price?.toLocaleString("vi-VN")}đ
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              {isAuthenticated ? (
                <>
                  {/* Avatar Dropdown */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="flex items-center justify-center size-10 rounded-full bg-primary/20 hover:bg-primary/30 transition-colors border-2 border-primary/30 overflow-hidden"
                    >
                      {user?.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name || "User"}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = "none";
                            e.target.nextElementSibling.style.display = "flex";
                          }}
                        />
                      ) : null}
                      <span
                        className={`material-symbols-outlined text-primary ${
                          user?.avatar ? "hidden" : ""
                        }`}
                      >
                        person
                      </span>
                    </button>

                    {/* Dropdown Menu */}
                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                        <button
                          onClick={() => handleDropdownItemClick("/profile")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[#0e1b13] hover:bg-primary/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-primary">
                            person
                          </span>
                          <span className="text-sm font-medium">
                            Hồ sơ người dùng
                          </span>
                        </button>

                        <button
                          onClick={() => handleDropdownItemClick("/orders")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[#0e1b13] hover:bg-primary/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-primary">
                            receipt_long
                          </span>
                          <span className="text-sm font-medium">
                            Lịch sử đơn hàng
                          </span>
                        </button>

                        {/* Management Link - Show for Admin, Manager, and Staff roles */}
                        {shouldShowManagement && (
                          <>
                            <div className="h-px bg-gray-200 my-2"></div>
                            <button
                              onClick={() => {
                                console.log(
                                  "🎯 [Header] Management button clicked!"
                                );
                                handleDropdownItemClick("/admin");
                              }}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-[#0e1b13] hover:bg-primary/10 transition-colors"
                            >
                              <span className="material-symbols-outlined text-primary">
                                admin_panel_settings
                              </span>
                              <span className="text-sm font-medium">
                                Quản trị viên
                              </span>
                            </button>
                          </>
                        )}

                        <div className="h-px bg-gray-200 my-2"></div>

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <span className="material-symbols-outlined">
                            logout
                          </span>
                          <span className="text-sm font-medium">Đăng xuất</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <Link to="/login">
                  <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors">
                    <span className="truncate">Đăng nhập</span>
                  </button>
                </Link>
              )}
              <Link to="/cart">
                <button className="relative flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-primary/20 text-[#0e1b13] gap-2 text-sm font-bold leading-normal tracking-[0.015em] min-w-0 px-2.5 hover:bg-primary/30 transition-colors">
                  <span className="material-symbols-outlined">
                    shopping_cart
                  </span>
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-red-600 text-white text-xs font-bold rounded-full border-2 border-background-light shadow-sm">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
