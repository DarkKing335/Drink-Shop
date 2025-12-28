import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/api';
import createLogger from '../utils/logger';
import Toast from '../components/Toast';
import { useScaleIn } from '../hooks/useGsapAnimation';

const logger = createLogger('ForgotPasswordPage');

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  
  const formRef = useScaleIn(0.5);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setToastMessage('Vui lòng nhập địa chỉ email hợp lệ!');
      setShowToast(true);
      return;
    }
    
    setLoading(true);

    try {
      // Call forgot password API
      const response = await authApi.forgotPassword(email);
      
      if (response.success) {
        setSuccess(true);
        setToastMessage('Email hướng dẫn đã được gửi!');
        setShowToast(true);
        logger.info('Password reset email sent to:', email);
      }
    } catch (err) {
      logger.error('Forgot password error:', err);
      const errorMessage = err.response?.data?.message || 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại.';
      setToastMessage(errorMessage);
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      <div className="flex h-full min-h-screen w-full items-center">
        <div className="mx-auto flex w-full max-w-6xl flex-1 rounded-xl">
          {/* Form Section */}
          <div className="flex w-full flex-1 flex-col justify-center px-6 py-12 lg:w-1/2 lg:flex-none lg:px-20 xl:px-24">
            <div ref={formRef} className="mx-auto w-full max-w-sm lg:w-96">
              {/* Header */}
              <div className="mb-10">
                <div className="flex items-center gap-3">
                  <div className="size-8 text-primary">
                    <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                      <path d="M13.8261 17.4264C16.7203 18.1174 20.2244 18.5217 24 18.5217C27.7756 18.5217 31.2797 18.1174 34.1739 17.4264C36.9144 16.7722 39.9967 15.2331 41.3563 14.1648L24.8486 40.6391C24.4571 41.267 23.5429 41.267 23.1514 40.6391L6.64374 14.1648C8.00331 15.2331 11.0856 16.7722 13.8261 17.4264Z" fill="currentColor"></path>
                      <path clipRule="evenodd" d="M39.998 12.236C39.9944 12.2537 39.9875 12.2845 39.9748 12.3294C39.9436 12.4399 39.8949 12.5741 39.8346 12.7175C39.8168 12.7597 39.7989 12.8007 39.7813 12.8398C38.5103 13.7113 35.9788 14.9393 33.7095 15.4811C30.9875 16.131 27.6413 16.5217 24 16.5217C20.3587 16.5217 17.0125 16.131 14.2905 15.4811C12.0012 14.9346 9.44505 13.6897 8.18538 12.8168C8.17384 12.7925 8.16216 12.767 8.15052 12.7408C8.09919 12.6249 8.05721 12.5114 8.02977 12.411C8.00356 12.3152 8.00039 12.2667 8.00004 12.2612C8.00004 12.261 8 12.2607 8.00004 12.2612C8.00004 12.2359 8.0104 11.9233 8.68485 11.3686C9.34546 10.8254 10.4222 10.2469 11.9291 9.72276C14.9242 8.68098 19.1919 8 24 8C28.8081 8 33.0758 8.68098 36.0709 9.72276C37.5778 10.2469 38.6545 10.8254 39.3151 11.3686C39.9006 11.8501 39.9857 12.1489 39.998 12.236ZM4.95178 15.2312L21.4543 41.6973C22.6288 43.5809 25.3712 43.5809 26.5457 41.6973L43.0534 15.223C43.0709 15.1948 43.0878 15.1662 43.104 15.1371L41.3563 14.1648C43.104 15.1371 43.1038 15.1374 43.104 15.1371L43.1051 15.135L43.1065 15.1325L43.1101 15.1261L43.1199 15.1082C43.1276 15.094 43.1377 15.0754 43.1497 15.0527C43.1738 15.0075 43.2062 14.9455 43.244 14.8701C43.319 14.7208 43.4196 14.511 43.5217 14.2683C43.6901 13.8679 44 13.0689 44 12.2609C44 10.5573 43.003 9.22254 41.8558 8.2791C40.6947 7.32427 39.1354 6.55361 37.385 5.94477C33.8654 4.72057 29.133 4 24 4C18.867 4 14.1346 4.72057 10.615 5.94478C8.86463 6.55361 7.30529 7.32428 6.14419 8.27911C4.99695 9.22255 3.99999 10.5573 3.99999 12.2609C3.99999 13.1275 4.29264 13.9078 4.49321 14.3607C4.60375 14.6102 4.71348 14.8196 4.79687 14.9689C4.83898 15.0444 4.87547 15.1065 4.9035 15.1529C4.91754 15.1762 4.92954 15.1957 4.93916 15.2111L4.94662 15.223L4.95178 15.2312ZM35.9868 18.996L24 38.22L12.0131 18.996C12.4661 19.1391 12.9179 19.2658 13.3617 19.3718C16.4281 20.1039 20.0901 20.5217 24 20.5217C27.9099 20.5217 31.5719 20.1039 34.6383 19.3718C35.082 19.2658 35.5339 19.1391 35.9868 18.996Z" fill="currentColor" fillRule="evenodd"></path>
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#0e1b13]">
                    Drinkify
                  </h2>
                </div>
                <div className="mt-8">
                  <h1 className="text-3xl font-extrabold leading-tight tracking-tighter text-[#0e1b13]">
                    Quên mật khẩu?
                  </h1>
                  <p className="mt-2 text-base text-[#4e976b]">
                    Đừng lo, chúng tôi sẽ giúp bạn lấy lại quyền truy cập.
                  </p>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <label className="flex flex-col">
                  <p className="pb-2 text-sm font-medium text-[#0e1b13]">
                    Email hoặc Tên tài khoản
                  </p>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input flex h-12 w-full flex-1 resize-none overflow-hidden rounded-lg border border-[#d0e7d9] bg-background-light p-3 text-base placeholder:text-[#4e976b] focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20"
                    placeholder="Nhập email hoặc tên tài khoản của bạn"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary px-5 text-base font-bold text-[#0e1b13] transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">
                    {loading ? 'Đang gửi...' : 'Gửi yêu cầu đặt lại mật khẩu'}
                  </span>
                </button>
              </form>

              {/* Success Message */}
              {success && (
                <div className="mt-6 flex items-start gap-3 rounded-lg border border-[#d0e7d9] bg-white p-4">
                  <div className="mt-0.5 text-primary">
                    <span className="material-symbols-outlined text-xl">
                      check_circle
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#0e1b13]">
                      Email hướng dẫn đã được gửi
                    </p>
                    <p className="mt-1 text-sm text-[#4e976b]">
                      Vui lòng kiểm tra hộp thư đến (và cả thư mục spam) để tìm email chứa liên kết đặt lại mật khẩu của bạn.
                    </p>
                  </div>
                </div>
              )}

              {/* Footer Link */}
              <div className="mt-10 text-center text-sm text-[#4e976b]">
                <p>
                  Nhớ lại mật khẩu?{' '}
                  <Link to="/login" className="font-bold text-primary hover:underline">
                    Đăng nhập ngay
                  </Link>
                </p>
              </div>
            </div>
          </div>

          {/* Image Section - Hidden on mobile */}
          <div className="relative hidden w-0 flex-1 lg:block">
            <div
              className="absolute inset-0 h-full w-full bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD3J7X0CbTVW1-rgXEl-voqMpSnMVVYiHjZa4QFlPM3AngneT7xffTb1F8nxR3_Sz7TLhjjXJi-JORtbW4XkGs1-eiE4BN6N620Trcl4PWzJTZepRq_5UMyajyPnIrxkGipVXZ-00oOx4yi6wV2e9pvB-0jxCuaAK1pE2V6kxsNw95-qfC6MsrrfNUx-9ry60tefWbdSELBCwrw6VQRwIDmGSdoyZog-iX7xRjrxs-e5-ahemQsfaeoh3NQTI_z33hQ96Xtwmr5_JuM')",
              }}
            ></div>
          </div>
        </div>
      </div>
      
      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type={success ? 'success' : 'error'}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
};

export default ForgotPasswordPage;
