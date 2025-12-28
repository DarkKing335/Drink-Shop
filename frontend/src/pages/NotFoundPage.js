import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFadeIn } from '../hooks/useGsapAnimation';

const NotFoundPage = () => {
  const navigate = useNavigate();
  const contentRef = useFadeIn(0.6);
  
  return (
    <main className="flex-grow flex items-center justify-center px-4 py-16">
      <div ref={contentRef} className="text-center max-w-2xl">
        {/* 404 Icon */}
        <div className="mb-8">
          <span className="material-symbols-outlined text-9xl text-primary">
            error_outline
          </span>
        </div>
        
        {/* Error Message */}
        <h1 className="text-6xl md:text-9xl font-black text-primary mb-4">404</h1>
        <h2 className="text-2xl md:text-3xl font-bold text-[#0e1b13] mb-4">
          Trang không tồn tại
        </h2>
        <p className="text-gray-600 mb-8 text-lg">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.
        </p>
        
        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link to="/">
            <button className="bg-primary text-[#0e1b13] font-bold py-3 px-8 rounded-lg hover:bg-opacity-90 transition-colors w-full sm:w-auto">
              Về trang chủ
            </button>
          </Link>
          <button 
            onClick={() => navigate(-1)}
            className="border-2 border-primary text-primary font-bold py-3 px-8 rounded-lg hover:bg-primary hover:text-[#0e1b13] transition-colors w-full sm:w-auto"
          >
            Quay lại
          </button>
        </div>
        
        {/* Popular Links */}
        <div className="border-t border-gray-200 pt-8">
          <p className="text-gray-600 mb-4 font-medium">Hoặc truy cập các trang phổ biến:</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/products" className="text-primary hover:underline font-medium">
              Sản phẩm
            </Link>
            <span className="text-gray-400">•</span>
            <Link to="/promotions" className="text-primary hover:underline font-medium">
              Khuyến mãi
            </Link>
            <span className="text-gray-400">•</span>
            <Link to="/contact" className="text-primary hover:underline font-medium">
              Liên hệ
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};

export default NotFoundPage;
