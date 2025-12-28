import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ChatBot from "./components/ChatBot";
import ScrollToTop from "./components/ScrollToTop";
import ScrollToTopButton from "./components/ScrollToTopButton";

// Pages
import HomePage from "./pages/HomePage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ProfilePage from "./pages/ProfilePage";
import OrderHistoryPage from "./pages/OrderHistoryPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import ContactPage from "./pages/ContactPage";
import AboutPage from "./pages/AboutPage";
import PromotionsPage from "./pages/PromotionsPage";
import NotFoundPage from "./pages/NotFoundPage";
import AccessDenied from "./pages/AccessDenied";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import MomoReturnPage from "./pages/MomoReturnPage";

// Components
import ProtectedRoute from "./components/ProtectedRoute";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCreateOrder from "./pages/admin/AdminCreateOrder";
import AdminCreateProduct from "./pages/admin/AdminCreateProduct";
import AdminCreateCustomer from "./pages/admin/AdminCreateCustomer";
import AdminEditCustomer from "./pages/admin/AdminEditCustomer";
import AdminCreateAccount from "./pages/admin/AdminCreateAccount";
import AdminEditAccount from "./pages/admin/AdminEditAccount";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminDiscounts from "./pages/admin/AdminDiscounts";
import AdminStatistics from "./pages/admin/AdminStatistics";
import AdminAccounts from "./pages/admin/AdminAccounts";
import AdminSettings from "./pages/admin/AdminSettings";

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isCheckoutPage = location.pathname === "/checkout";

  return (
    <div className="flex flex-col min-h-screen bg-background-light">
      {!isAdminRoute && !isCheckoutPage && <Header />}
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/momo-return"
          element={
            <ProtectedRoute>
              <MomoReturnPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-success/:orderId"
          element={
            <ProtectedRoute>
              <OrderSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrderHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:orderId"
          element={
            <ProtectedRoute>
              <OrderDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/promotions" element={<PromotionsPage />} />

        {/* Admin Routes - Protected (Admin, Manager, Staff) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager", "Staff"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager", "Staff"]}>
              <AdminOrders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders/create"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager", "Staff"]}>
              <AdminCreateOrder />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager", "Staff"]}>
              <AdminProducts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products/create"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager", "Staff"]}>
              <AdminCreateProduct />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager"]}>
              <AdminCustomers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/create"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager"]}>
              <AdminCreateCustomer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers/edit/:id"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager"]}>
              <AdminEditCustomer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/discounts"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager"]}>
              <AdminDiscounts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/statistics"
          element={
            <ProtectedRoute requireRole={["Admin", "Manager"]}>
              <AdminStatistics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/accounts"
          element={
            <ProtectedRoute requireRole={["Admin"]}>
              <AdminAccounts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/accounts/create"
          element={
            <ProtectedRoute requireRole={["Admin"]}>
              <AdminCreateAccount />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/accounts/edit/:id"
          element={
            <ProtectedRoute requireRole={["Admin"]}>
              <AdminEditAccount />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute requireRole={["Admin"]}>
              <AdminSettings />
            </ProtectedRoute>
          }
        />

        {/* Access Denied */}
        <Route path="/access-denied" element={<AccessDenied />} />

        {/* 404 Not Found */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {!isAdminRoute && !isCheckoutPage && <ScrollToTopButton />}
      {!isAdminRoute && !isCheckoutPage && <Footer />}
      {!isAdminRoute && !isCheckoutPage && <ChatBot />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <ScrollToTop />
        <AppContent />
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
