import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * ProtectedRoute Component
 * Protects routes that require authentication and specific roles
 * 
 * @param {Array|String} requireRole - Required role(s) to access route
 * @param {ReactNode} children - Child components to render if authorized
 */
const ProtectedRoute = ({ children, requireRole }) => {
  const { user, loading, hasRole } = useAuth();

  // Show nothing while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check role if requireRole is specified
  if (requireRole) {
    const hasRequiredRole = hasRole(requireRole);
    if (!hasRequiredRole) {
      return <Navigate to="/access-denied" replace />;
    }
  }

  // User is authenticated and has required role
  return children;
};

export default ProtectedRoute;
