import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import createLogger from '../utils/logger';
import { useScaleIn } from '../hooks/useGsapAnimation';
import Toast from '../components/Toast';

const logger = createLogger('LoginPage');

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  const formRef = useScaleIn(0.5);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    console.log('🔐 [LoginPage] Login attempt with:', email);

    try {
      const response = await authApi.login(email, password);
      
      console.log('📥 [LoginPage] Login response:', response);
      
      if (response.success) {
        console.log('✅ [LoginPage] Login successful!');
        console.log('👤 [LoginPage] User data:', response.data);
        console.log('👔 [LoginPage] User role:', response.data?.role);
        
        // IMMEDIATELY dispatch event BEFORE navigation
        console.log('🔔 [LoginPage] Dispatching user-logged-in event...');
        window.dispatchEvent(new Event('user-logged-in'));
        
        // Small delay to ensure event is processed
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Check if user has admin/manager/staff role
        const userRole = response.data?.role;
        console.log('🎯 [LoginPage] Checking role for redirect:', userRole);
        
        if (['Admin', 'Manager', 'Staff'].includes(userRole)) {
          console.log('➡️ [LoginPage] Redirecting to ADMIN dashboard');
          navigate('/admin');
        } else {
          console.log('➡️ [LoginPage] Redirecting to HOMEPAGE');
          navigate('/');
        }
      } else {
        console.log('❌ [LoginPage] Login failed:', response.message);
        setToastMessage(response.message || 'Đăng nhập thất bại');
        setShowToast(true);
      }
    } catch (err) {
      console.error('❌ [LoginPage] Login error:', err);
      console.error('❌ [LoginPage] Error response:', err.response?.data);
      setToastMessage(err.response?.data?.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col bg-background-light font-display overflow-x-hidden">
      <div className="layout-container flex h-full grow flex-col">
        <div className="px-4 flex flex-1 justify-center items-center py-10 sm:py-20">
          <div ref={formRef} className="layout-content-container flex flex-col w-full max-w-md">
            {/* Logo and Heading */}
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-5xl">
                  local_bar
                </span>
              </div>
              <h1 className="text-slate-900 tracking-tight text-[32px] font-bold leading-tight text-center pb-3">
                Chào Mừng Trở Lại
              </h1>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-6">
              {/* Email/Phone Input */}
              <div className="flex w-full flex-wrap items-end gap-4">
                <label className="flex flex-col min-w-40 flex-1">
                  <p className="text-slate-900 text-base font-medium leading-normal pb-2">
                    Email hoặc Số điện thoại
                  </p>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-slate-900 focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-slate-300 bg-white h-14 placeholder:text-slate-400 p-[15px] text-base font-normal leading-normal transition-colors duration-200"
                    placeholder="Nhập email hoặc số điện thoại của bạn"
                  />
                </label>
              </div>

              {/* Password Input */}
              <div className="flex w-full flex-wrap items-end gap-4">
                <label className="flex flex-col min-w-40 flex-1">
                  <p className="text-slate-900 text-base font-medium leading-normal pb-2">
                    Mật khẩu
                  </p>
                  <div className="relative flex w-full flex-1 items-stretch">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-slate-900 focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-slate-300 bg-white h-14 placeholder:text-slate-400 p-[15px] pr-12 text-base font-normal leading-normal transition-colors duration-200"
                      placeholder="Nhập mật khẩu của bạn"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center justify-center pr-4 text-slate-400 hover:text-primary transition-colors duration-200"
                    >
                      <span className="material-symbols-outlined">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </label>
              </div>

              {/* Forgot Password Link */}
              <div className="flex justify-end mt-2">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium leading-normal text-primary/80 hover:text-primary underline transition-colors duration-200"
                >
                  Quên mật khẩu?
                </Link>
              </div>

              {/* Login Button */}
              <div className="flex py-6 justify-center">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-w-[84px] w-full max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-5 flex-1 bg-primary text-white text-base font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-opacity duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background-light disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">
                    {loading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
                  </span>
                </button>
              </div>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-4">
              <hr className="flex-grow border-slate-200" />
              <span className="text-sm text-slate-500">
                Hoặc đăng nhập với
              </span>
              <hr className="flex-grow border-slate-200" />
            </div>

            {/* OAuth Buttons - Redesigned */}
            <div className="grid grid-cols-2 gap-4 mt-6">
              <button 
                type="button"
                className="flex items-center justify-center gap-3 h-12 px-4 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 group"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                <span className="text-sm font-medium text-slate-700">Google</span>
              </button>
              
              <button 
                type="button"
                className="flex items-center justify-center gap-3 h-12 px-4 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 group"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" fill="#1877F2"/>
                </svg>
                <span className="text-sm font-medium text-slate-700">Facebook</span>
              </button>
            </div>

            {/* Signup Link */}
            <div className="flex justify-center pt-8">
              <p className="text-slate-500 text-sm font-normal leading-normal">
                Chưa có tài khoản?{' '}
                <Link
                  to="/signup"
                  className="font-bold text-primary/90 hover:text-primary underline"
                >
                  Đăng ký ngay
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type="error"
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
};

export default LoginPage;
