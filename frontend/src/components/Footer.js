import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-primary/10 mt-12">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Contact Information */}
          <div>
            <h4 className="font-bold text-lg mb-4 text-[#0e1b13]">
              Thông tin liên hệ
            </h4>
            <ul className="space-y-2 text-sm text-[#0e1b13]/80">
              <li>Địa chỉ: 123 Đường ABC, Quận 1, TP.HCM</li>
              <li>Email: support@drinkify.com</li>
              <li>Hotline: 1900 1234</li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-lg mb-4 text-[#0e1b13]">
              Liên kết nhanh
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  className="text-[#0e1b13]/80 hover:text-primary"
                  href="/policies/shipping"
                >
                  Chính sách giao hàng
                </a>
              </li>
              <li>
                <a
                  className="text-[#0e1b13]/80 hover:text-primary"
                  href="/policies/returns"
                >
                  Chính sách đổi trả
                </a>
              </li>
              <li>
                <a
                  className="text-[#0e1b13]/80 hover:text-primary"
                  href="/policies/terms"
                >
                  Điều khoản dịch vụ
                </a>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h4 className="font-bold text-lg mb-4 text-[#0e1b13]">
              Mạng xã hội
            </h4>
            <div className="flex space-x-4">
              <a
                className="text-[#0e1b13]/80 hover:text-primary"
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  aria-hidden="true"
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    clipRule="evenodd"
                    d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"
                    fillRule="evenodd"
                  ></path>
                </svg>
              </a>
              <a
                className="text-[#0e1b13]/80 hover:text-primary"
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  aria-hidden="true"
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    clipRule="evenodd"
                    d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.024.06 1.378.06 3.808s-.012 2.784-.06 3.808c-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.024.048-1.378.06-3.808.06s-2.784-.012-3.808-.06c-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.048-1.024-.06-1.378-.06-3.808s.012-2.784.06-3.808c.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 013.45 2.525c.636-.247 1.363-.416 2.427-.465C6.901 2.013 7.255 2 9.685 2h2.63zM12 9.25a2.75 2.75 0 100 5.5 2.75 2.75 0 000-5.5zm-4.375 2.75a4.375 4.375 0 118.75 0 4.375 4.375 0 01-8.75 0zM16.813 6.813a1.125 1.125 0 10-2.25 0 1.125 1.125 0 002.25 0z"
                    fillRule="evenodd"
                  ></path>
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-primary/20 mt-8 pt-4 text-center text-sm text-[#0e1b13]/70">
          © 2024 Drinkify. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
