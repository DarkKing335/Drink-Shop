import { useState, useEffect } from 'react';

/**
 * Simplified useAuth hook with extensive debugging
 */
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Function to load user from localStorage
  const loadUserFromStorage = () => {
    console.log('🔄 [useAuth] Loading user from storage...');
    try {
      const token = localStorage.getItem('auth_token');
      const userDataStr = localStorage.getItem('user_data');
      
      console.log('🔑 [useAuth] Token exists:', !!token);
      console.log('👤 [useAuth] User data string:', userDataStr);
      
      if (token && userDataStr) {
        const userData = JSON.parse(userDataStr);
        console.log('✅ [useAuth] Parsed user data:', userData);
        console.log('👔 [useAuth] User role:', userData.role);
        setUser(userData);
      } else {
        console.log('❌ [useAuth] No token or user data found');
        setUser(null);
      }
    } catch (error) {
      console.error('❌ [useAuth] Error loading user:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount
  useEffect(() => {
    console.log('🚀 [useAuth] Hook mounted, loading user...');
    loadUserFromStorage();
  }, []); // Only run once on mount

  // Listen for storage changes (from other tabs) - REMOVED for now to simplify
  // Listen for login events
  useEffect(() => {
    const handleLogin = () => {
      console.log('🔔 [useAuth] Login event received!');
      loadUserFromStorage();
    };

    const handleUserUpdate = () => {
      console.log('🔔 [useAuth] User-updated event received!');
      loadUserFromStorage();
    };

    window.addEventListener('user-logged-in', handleLogin);
    window.addEventListener('user-updated', handleUserUpdate);
    
    return () => {
      window.removeEventListener('user-logged-in', handleLogin);
      window.removeEventListener('user-updated', handleUserUpdate);
    };
  }, []);

  // Check if user is authenticated
  const isAuthenticated = () => {
    const result = !!user && !!localStorage.getItem('auth_token');
    console.log('🔐 [useAuth] isAuthenticated:', result, 'user:', user);
    return result;
  };

  // Check if user is Admin
  const isAdmin = () => {
    const result = user?.role === 'Admin';
    console.log('👑 [useAuth] isAdmin:', result, 'role:', user?.role);
    return result;
  };

  // Check if user is Manager or Admin
  const isManager = () => {
    const result = user?.role === 'Manager' || user?.role === 'Admin';
    console.log('💼 [useAuth] isManager:', result, 'role:', user?.role);
    return result;
  };

  // Check if user is Staff, Manager, or Admin
  const isStaff = () => {
    const result = user?.role === 'Staff' || user?.role === 'Manager' || user?.role === 'Admin';
    console.log('🔧 [useAuth] isStaff:', result, 'role:', user?.role);
    return result;
  };

  // Check if user has specific role(s)
  const hasRole = (roles) => {
    if (!user) {
      console.log('❌ [useAuth] hasRole: no user');
      return false;
    }
    const userRole = user.role;
    if (Array.isArray(roles)) {
      const result = roles.includes(userRole);
      console.log('✔️ [useAuth] hasRole:', roles, 'user has:', userRole, 'result:', result);
      return result;
    }
    const result = userRole === roles;
    console.log('✔️ [useAuth] hasRole:', roles, 'user has:', userRole, 'result:', result);
    return result;
  };

  // Logout
  const logout = () => {
    console.log('🚪 [useAuth] Logging out...');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    localStorage.removeItem('user_id');
    setUser(null);
    window.location.href = '/';
  };

  console.log('📊 [useAuth] Current state:', { user, loading });

  return {
    user,
    loading,
    isAuthenticated,
    isAdmin,
    isManager,
    isStaff,
    hasRole,
    logout,
  };
};

export default useAuth;
