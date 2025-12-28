import React from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import createLogger from '../utils/logger';

const logger = createLogger('ChatBotProductCard');

/**
 * Compact Product Card for ChatBot conversations
 */
const ChatBotProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  if (!product) return null;

  const handleViewDetails = (e) => {
    e.stopPropagation();
    navigate(`/products/${product._id || product.id}`);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    
    try {
      addToCart({
        id: product._id || product.id,
        name: product.name,
        price: product.price,
        image: product.imageUrl|| product.image,
        imageAlt: product.name,
        category: product.category,
      });
      
      logger.info('Added product from chatbot:', product.name);
    } catch (error) {
      logger.error('Failed to add product:', error);
    }
  };

  const inStock = product.stock === undefined || product.stock > 0;

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 border border-primary/20 rounded-xl p-3 shadow-md hover:shadow-lg transition-all my-2 max-w-sm">
      <div className="flex gap-3">
        {/* Product Image */}
        <div className="flex-shrink-0">
          <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 relative">
            <img
              src={product.imageUrl || product.image || '/placeholder-drink.png'}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = '/placeholder-drink.png';
              }}
            />
            {!inStock && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white text-xs font-bold">Hết</span>
              </div>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-sm text-gray-900 line-clamp-1">
              {product.name}
            </h4>
            
            {product.description && (
              <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex items-end justify-between mt-2">
            <div>
              <span className="text-primary font-bold text-base">
                {product.price?.toLocaleString('vi-VN')}đ
              </span>
              {product.stock !== undefined && (
                <span className={`block text-xs ${inStock ? 'text-green-600' : 'text-red-600'}`}>
                  {inStock ? `Còn ${product.stock}` : 'Hết hàng'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200">
        <button
          onClick={handleViewDetails}
          className="flex-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1"
        >
          <span className="material-symbols-outlined !text-base">visibility</span>
          Chi tiết
        </button>
        <button
          onClick={handleAddToCart}
          disabled={!inStock}
          className="flex-1 px-3 py-2 bg-gradient-to-r from-primary to-primary/90 hover:shadow-md text-gray-900 text-xs font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
        >
          <span className="material-symbols-outlined !text-base">shopping_cart</span>
          Thêm giỏ
        </button>
      </div>
    </div>
  );
};

/**
 * Message component with markdown support
 */
export const ChatMessage = ({ message }) => {
  const isBot = message.type === 'bot';
  const timestamp = message.timestamp 
    ? new Date(message.timestamp).toLocaleTimeString('vi-VN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }) 
    : '';

  // Check if message contains product data
  const hasProducts = message.products && Array.isArray(message.products) && message.products.length > 0;

  return (
    <div className={`flex items-start gap-3 ${!isBot ? 'flex-row-reverse' : ''} animate-fadeIn`}>
      {isBot && (
        <div className="flex-shrink-0 size-8 bg-gradient-to-br from-primary/30 to-primary/10 rounded-full flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-lg text-primary">smart_toy</span>
        </div>
      )}
      
      <div className="flex flex-col max-w-[85%]">
        <div
          className={`p-3 rounded-lg shadow-sm ${
            isBot
              ? 'bg-gradient-to-br from-white to-gray-50 text-gray-800 rounded-tl-none border border-gray-100'
              : 'bg-gradient-to-br from-primary to-primary/90 text-gray-900 rounded-tr-none'
          }`}
        >
          {/* Markdown Content */}
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="text-sm leading-relaxed mb-2 last:mb-0">{children}</p>,
                strong: ({ children }) => <strong className="font-bold text-gray-900">{children}</strong>,
                em: ({ children }) => <em className="italic">{children}</em>,
                ul: ({ children }) => <ul className="list-disc list-inside space-y-1 text-sm">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 text-sm">{children}</ol>,
                li: ({ children }) => <li className="text-sm">{children}</li>,
                code: ({ children }) => (
                  <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                ),
              }}
            >
              {message.text}
            </ReactMarkdown>
          </div>

          {/* Tool indicator */}
          {message.tool && message.tool.invoked && (
            <div className="mt-2 pt-2 border-t border-gray-200 text-xs opacity-75">
              <div className="flex items-center gap-1">
                <span>🔧</span>
                <span className="font-semibold capitalize">
                  {message.tool.name?.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Product Cards */}
        {hasProducts && (
          <div className="mt-2 space-y-2">
            {message.products.map((product, idx) => (
              <ChatBotProductCard key={idx} product={product} />
            ))}
          </div>
        )}

        {/* Timestamp */}
        {timestamp && (
          <span className={`text-xs text-gray-400 mt-1 ${isBot ? 'text-left' : 'text-right'}`}>
            {timestamp}
          </span>
        )}

        {/* Error indicator with retry */}
        {message.error && message.retryable && (
          <button
            onClick={() => message.onRetry?.()}
            className="mt-2 text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
          >
            <span className="material-symbols-outlined !text-sm">refresh</span>
            Thử lại
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatBotProductCard;
