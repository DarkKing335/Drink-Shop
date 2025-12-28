import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import createLogger from '../utils/logger';
import Toast from '../components/Toast';
import { useScaleIn } from '../hooks/useGsapAnimation';

const logger = createLogger('SignupPage');

const SignupPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  const formRef = useScaleIn(0.5);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setToastMessage('Mật khẩu xác nhận không khớp');
      setShowToast(true);
      return;
    }

    if (formData.password.length < 8) {
      setToastMessage('Mật khẩu phải có ít nhất 8 ký tự');
      setShowToast(true);
      return;
    }

    setLoading(true);

    try {
      const response = await authApi.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      if (response.success) {
        logger.info('Signup successful');
        navigate('/login');
      } else {
        setToastMessage(response.message || 'Đăng ký thất bại');
        setShowToast(true);
      }
    } catch (err) {
      logger.error('Signup error:', err);
      setToastMessage(err.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.');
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
                    Tạo tài khoản mới
                  </h1>
                  <p className="mt-2 text-base text-[#4e976b]">
                    Cùng khám phá thế giới đồ uống tuyệt vời của chúng tôi!
                  </p>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                <label className="flex flex-col">
                  <p className="pb-2 text-sm font-medium text-[#0e1b13]">
                    Họ và Tên
                  </p>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="form-input flex h-12 w-full flex-1 resize-none overflow-hidden rounded-lg border border-[#d0e7d9] bg-background-light p-3 text-base placeholder:text-[#4e976b] focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20"
                    placeholder="Nhập họ và tên của bạn"
                  />
                </label>

                <label className="flex flex-col">
                  <p className="pb-2 text-sm font-medium text-[#0e1b13]">
                    Email
                  </p>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="form-input flex h-12 w-full flex-1 resize-none overflow-hidden rounded-lg border border-[#d0e7d9] bg-background-light p-3 text-base placeholder:text-[#4e976b] focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20"
                    placeholder="nguyenvana@email.com"
                  />
                </label>

                <label className="flex flex-col">
                  <p className="pb-2 text-sm font-medium text-[#0e1b13]">
                    Mật khẩu
                  </p>
                  <div className="relative flex items-center">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      value={formData.password}
                      onChange={handleChange}
                      className="form-input flex h-12 w-full flex-1 resize-none overflow-hidden rounded-lg border border-[#d0e7d9] bg-background-light p-3 pr-12 text-base placeholder:text-[#4e976b] focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20"
                      placeholder="Nhập mật khẩu của bạn"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-[#4e976b]"
                    >
                      <span className="material-symbols-outlined text-xl">
                        {showPassword ? 'visibility' : 'visibility_off'}
                      </span>
                    </button>
                  </div>
                </label>

                <label className="flex flex-col">
                  <p className="pb-2 text-sm font-medium text-[#0e1b13]">
                    Nhập lại mật khẩu
                  </p>
                  <div className="relative flex items-center">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="form-input flex h-12 w-full flex-1 resize-none overflow-hidden rounded-lg border border-[#d0e7d9] bg-background-light p-3 pr-12 text-base placeholder:text-[#4e976b] focus:border-primary focus:outline-0 focus:ring-2 focus:ring-primary/20"
                      placeholder="Xác nhận lại mật khẩu"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 text-[#4e976b]"
                    >
                      <span className="material-symbols-outlined text-xl">
                        {showConfirmPassword ? 'visibility' : 'visibility_off'}
                      </span>
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary px-5 text-base font-bold text-[#0e1b13] transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">
                    {loading ? 'Đang đăng ký...' : 'Đăng ký'}
                  </span>
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-8">
                <div aria-hidden="true" className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#d0e7d9]"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-background-light px-2 text-[#4e976b]">
                    Hoặc tiếp tục với
                  </span>
                </div>
              </div>

              {/* Social Logins */}
              <div className="grid grid-cols-2 gap-4">
                <button className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-[#d0e7d9] bg-white px-4 text-sm font-medium text-[#0e1b13] transition-colors hover:bg-gray-50">
                  <svg className="size-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.9999 12.2273C21.9999 11.4545 21.9363 10.7273 21.809 10H12.2272V14.1818H17.7954C17.5908 15.5455 16.8908 16.6818 15.7954 17.4545V20.1364H19.5226C21.1454 18.6818 21.9999 16.2727 21.9999 13.3636V12.2273Z" fill="#4285F4"></path>
                    <path d="M12.2272 22C15.0908 22 17.4999 21.0455 19.5226 19.6364L15.7954 17.4545C14.8317 18.0909 13.6363 18.5 12.2272 18.5C9.609 18.5 7.39083 16.8182 6.56811 14.5H2.7272V17.2727C4.65902 20.1364 8.16356 22 12.2272 22Z" fill="#34A853"></path>
                    <path d="M6.56818 14.5C6.31364 13.7273 6.18182 12.9091 6.18182 12C6.18182 11.0909 6.31364 10.2727 6.56818 9.5V6.72727H2.72727C2.26364 7.72727 2 8.81818 2 10.0455C2 11.2727 2.26364 12.3636 2.72727 13.3636L6.56818 14.5Z" fill="#FBBC05"></path>
                    <path d="M12.2272 5.5C13.7499 5.5 15.1817 6.04545 16.2726 7.04545L19.5908 3.86364C17.4999 1.95455 15.0908 1 12.2272 1C8.16356 1 4.65902 2.86364 2.7272 5.72727L6.56811 8.5C7.39083 6.18182 9.609 5.5 12.2272 5.5Z" fill="#EA4335"></path>
                  </svg>
                  <span>Google</span>
                </button>
                <button className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-[#d0e7d9] bg-white px-4 text-sm font-medium text-[#0e1b13] transition-colors hover:bg-gray-50">
                  <svg className="size-5" fill="#1877F2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.323-1.325z"></path>
                  </svg>
                  <span>Facebook</span>
                </button>
              </div>

              {/* Footer Links */}
              <div className="mt-10 text-center text-sm text-[#4e976b]">
                <p>
                  Bạn đã có tài khoản?{' '}
                  <Link to="/login" className="font-bold text-primary hover:underline">
                    Đăng nhập ngay
                  </Link>
                </p>
                <p className="mx-auto mt-4 max-w-xs">
                  Bằng việc đăng ký, bạn đồng ý với{' '}
                  <a className="font-medium text-[#0e1b13] hover:underline" href="#">
                    Điều khoản Dịch vụ
                  </a>{' '}
                  và{' '}
                  <a className="font-medium text-[#0e1b13] hover:underline" href="#">
                    Chính sách Bảo mật
                  </a>{' '}
                  của chúng tôi.
                </p>
              </div>
            </div>
          </div>

          {/* Image Section - Hidden on mobile */}
          <div className="relative hidden w-0 flex-1 lg:block">
            <div
              className="absolute inset-0 h-full w-full bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDWe2Ob6NoqhG57WdbH7gs9izeebdEAlhlRp34wD2wJNmNE7_YzRD1mZCGgRCv_VVk6lzQDMxAjUVEBAMtyyspN8ucaC19FGapVXitkYCtbEd6PSsq35QfUzAANf4Ik6yK5IxTbTp49Hd4mCywdlHN5ogKDszJ-wdAy-tHvz8FfSt8r8VTLgqM_MX-5oUUjdoXTmSHxK1fRFD2hsknMLIg-lhrx3VVMiGWjdltzAQ-dxAGndupj8nANDxE5rWwe9R99_yY1e_CJVdNc')",
              }}
            ></div>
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

export default SignupPage;
