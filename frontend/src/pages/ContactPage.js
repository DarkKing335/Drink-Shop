import React, { useState } from 'react';
import { contactApi } from '../services/api';
import createLogger from '../utils/logger';
import Toast from '../components/Toast';
import { useFadeIn, useStaggerAnimation } from '../hooks/useGsapAnimation';

const logger = createLogger('ContactPage');

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  
  // Animation refs
  const contentRef = useFadeIn(0.6);
  const contactInfoRef = useStaggerAnimation(0.1, 0.4);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Limit message to 500 characters
    if (name === 'message' && value.length > 500) return;
    
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await contactApi.submit(formData);
      
      if (response.success) {
        setFormData({ name: '', email: '', subject: '', message: '' });
        setToastMessage('Tin nhắn của bạn đã được gửi thành công! Chúng tôi sẽ liên hệ lại sớm.');
        setToastType('success');
        setShowToast(true);
        logger.info('Contact form submitted successfully');
      } else {
        setToastMessage(response.message || 'Gửi tin nhắn thất bại');
        setToastType('error');
        setShowToast(true);
      }
    } catch (err) {
      logger.error('Contact form error:', err);
      setToastMessage('Có lỗi xảy ra. Vui lòng thử lại sau.');
      setToastType('error');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-1">
      <div ref={contentRef} className="container mx-auto px-4 py-10 sm:py-16 max-w-[1200px]">
        {/* Page Header */}
        <div className="flex flex-wrap justify-between gap-3 mb-10">
          <div class="flex min-w-72 flex-col gap-3">
            <h1 className="text-[#0e1b13] text-4xl font-black leading-tight tracking-[-0.033em]">
              Liên hệ với chúng tôi
            </h1>
            <p className="text-[#4e976b] text-base font-normal leading-normal">
              Bạn có câu hỏi, góp ý hay muốn hợp tác? Hãy điền vào biểu mẫu bên dưới hoặc liên hệ trực tiếp với chúng tôi.
            </p>
          </div>
        </div>

        {/* Main Content: Form + Info */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          {/* Left Column: Contact Form */}
          <div className="flex flex-col gap-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <label className="flex flex-col min-w-40 flex-1">
                  <p className="text-[#0e1b13] text-base font-medium leading-normal pb-2">
                    Họ và Tên
                  </p>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-primary/20 bg-background-light focus:border-primary h-14 placeholder:text-[#4e976b] p-[15px] text-base font-normal leading-normal transition-all"
                    placeholder="Nhập họ và tên của bạn"
                  />
                </label>
                <label className="flex flex-col min-w-40 flex-1">
                  <p className="text-[#0e1b13] text-base font-medium leading-normal pb-2">
                    Email
                  </p>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-primary/20 bg-background-light focus:border-primary h-14 placeholder:text-[#4e976b] p-[15px] text-base font-normal leading-normal transition-all"
                    placeholder="Nhập địa chỉ email của bạn"
                  />
                </label>
              </div>

              <label className="flex flex-col min-w-40 flex-1">
                <p className="text-[#0e1b13] text-base font-medium leading-normal pb-2">
                  Tiêu đề
                </p>
                <input
                  type="text"
                  name="subject"
                  required
                  value={formData.subject}
                  onChange={handleChange}
                  className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-primary/20 bg-background-light focus:border-primary h-14 placeholder:text-[#4e976b] p-[15px] text-base font-normal leading-normal transition-all"
                  placeholder="Nhập tiêu đề tin nhắn"
                />
              </label>

              <label className="flex flex-col min-w-40 flex-1">
                <p className="text-[#0e1b13] text-base font-medium leading-normal pb-2">
                  Nội dung tin nhắn
                </p>
                <textarea
                  name="message"
                  required
                  value={formData.message}
                  onChange={handleChange}
                  maxLength={500}
                  className="form-textarea flex w-full min-w-0 flex-1 resize-y overflow-hidden rounded-lg text-[#0e1b13] focus:outline-0 focus:ring-2 focus:ring-primary/50 border border-primary/20 bg-background-light focus:border-primary min-h-36 placeholder:text-[#4e976b] p-[15px] text-base font-normal leading-normal transition-all"
                  placeholder="Nội dung bạn muốn gửi đến chúng tôi..."
                ></textarea>
                <div className="text-sm text-right text-[#4e976b]">
                  {formData.message.length}/500 ký tự
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-6 bg-primary text-[#0e1b13] text-base font-bold leading-normal tracking-[0.015em] hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="truncate">
                  {loading ? 'Đang gửi...' : 'Gửi Tin Nhắn'}
                </span>
              </button>
            </form>
          </div>

          {/* Right Column: Contact Info & Map */}
          <div className="flex flex-col gap-8">
            {/* Contact Information */}
            <div ref={contactInfoRef} className="flex flex-col gap-6 p-6 rounded-xl bg-primary/10">
              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-primary mt-1">
                  location_on
                </span>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-[#0e1b13]">
                    Địa chỉ
                  </h3>
                  <p className="text-base text-[#4e976b]">
                    123 Đường ABC, Quận 1, Thành phố Hồ Chí Minh
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-primary mt-1">
                  mail
                </span>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-[#0e1b13]">
                    Email
                  </h3>
                  <p className="text-base text-[#4e976b]">
                    support@drinkify.com
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-primary mt-1">
                  call
                </span>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-[#0e1b13]">
                    Điện thoại
                  </h3>
                  <p className="text-base text-[#4e976b]">
                    (+84) 987 654 321
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-primary mt-1">
                  schedule
                </span>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-[#0e1b13]">
                    Giờ làm việc
                  </h3>
                  <p className="text-base text-[#4e976b]">
                    Thứ Hai - Chủ Nhật: 8:00 - 22:00
                  </p>
                </div>
              </div>
            </div>
            
            {/* Social Media Links */}
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-bold text-[#0e1b13]">Theo dõi chúng tôi</h3>
              <div className="flex gap-3">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary hover:bg-primary hover:text-[#0e1b13] transition-colors"
                  aria-label="Facebook"
                >
                  <span className="material-symbols-outlined">public</span>
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary hover:bg-primary hover:text-[#0e1b13] transition-colors"
                  aria-label="Instagram"
                >
                  <span className="material-symbols-outlined">photo_camera</span>
                </a>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary hover:bg-primary hover:text-[#0e1b13] transition-colors"
                  aria-label="Twitter"
                >
                  <span className="material-symbols-outlined">chat</span>
                </a>
                <a
                  href="tel:+84987654321"
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 text-primary hover:bg-primary hover:text-[#0e1b13] transition-colors"
                  aria-label="Zalo"
                >
                  <span className="material-symbols-outlined">phone</span>
                </a>
              </div>
            </div>

            {/* Google Map */}
            <div>
              <h3 className="text-lg font-bold text-[#0e1b13] mb-4">
                Tìm chúng tôi trên bản đồ
              </h3>
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-primary/20">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.44791338038!2d106.69527967588301!3d10.77699238937213!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31752f3855ab30d7%3A0xf8a6d48e8f69aca1!2zTmjDoCBow6F0IFRow6BuaCBwaOG7kSBI4buTIENow60gTWluaA!5e0!3m2!1svi!2s!4v1700469399435!5m2!1svi!2s"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Drinkify Location Map"
                ></iframe>
              </div>
            </div>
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

export default ContactPage;
