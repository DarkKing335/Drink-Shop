import React, { useState, useEffect, useRef } from 'react';
import { aiApi } from '../services/api';
import createLogger from '../utils/logger';
import { ChatMessage } from './ChatBotProductCard';

const logger = createLogger('ChatBot');

// Typing Indicator Component
const TypingIndicator = () => (
  <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg rounded-tl-none w-fit">
    <div className="flex items-center gap-1">
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
    <span className="text-xs text-gray-600">Đang trả lời...</span>
  </div>
);

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const userId = localStorage.getItem('user_id') || 'anonymous';

  // Load conversation from localStorage on mount
  useEffect(() => {
    const savedConversations = localStorage.getItem('chatbot_conversations');
    if (savedConversations) {
      try {
        const conversations = JSON.parse(savedConversations);
        if (conversations[userId] && conversations[userId].messages) {
          setMessages(conversations[userId].messages);
        } else {
          setMessages([{
            type: 'bot',
            text: 'Xin chào! Tôi là **AI Tư vấn Drinkify** 🧋\n\nTôi có thể giúp bạn:\n- 🔍 Tìm đồ uống phù hợp\n- 💰 Xem khuyến mãi\n- 📦 Theo dõi đơn hàng\n- ❓ Giải đáp thắc mắc\n\nBạn cần giúp gì hôm nay?',
            timestamp: new Date().toISOString(),
          }]);
        }
      } catch (error) {
        logger.error('Failed to load conversation:', error);
        setMessages([{
          type: 'bot',
          text: 'Xin chào! Tôi là **AI Tư vấn Drinkify** 🧋\n\nBạn cần giúp gì hôm nay?',
          timestamp: new Date().toISOString(),
        }]);
      }
    } else {
      setMessages([{
        type: 'bot',
        text: 'Xin chào! Tôi là **AI Tư vấn Drinkify** 🧋\n\nTôi có thể giúp bạn:\n- 🔍 Tìm đồ uống phù hợp\n- 💰 Xem khuyến mãi\n- 📦 Theo dõi đơn hàng\n- ❓ Giải đáp thắc mắc\n\nBạn cần giúp gì hôm nay?',
        timestamp: new Date().toISOString(),
      }]);
    }
  }, [userId]);

  // Save conversation to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      const savedConversations = localStorage.getItem('chatbot_conversations');
      const conversations = savedConversations ? JSON.parse(savedConversations) : {};
      
      conversations[userId] = {
        messages,
        lastUpdated: new Date().toISOString(),
      };
      
      localStorage.setItem('chatbot_conversations', JSON.stringify(conversations));
    }
  }, [messages, userId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending]);

  const handleSendMessage = async () => {
    if (input.trim() === '' || isSending) return;

    const userMessage = input;
    setInput('');
    
    const newUserMessage = {
      type: 'user',
      text: userMessage,
      timestamp: new Date().toISOString(),
    };
    
    setMessages((prev) => [...prev, newUserMessage]);
    setIsSending(true);

    try {
      const token = localStorage.getItem('auth_token');

      if (!token) {
        setMessages((prev) => [...prev, {
          type: 'bot',
          text: '🔐 **Vui lòng đăng nhập** để sử dụng AI tư vấn.\n\nBạn có thể đăng nhập để tôi có thể giúp bạn tốt hơn!',
          timestamp: new Date().toISOString(),
        }]);
        setIsSending(false);
        return;
      }

      const response = await aiApi.chatSmart(
        userMessage,
        `conv_${userId}_${Date.now()}`,
        userId
      );

      if (response.success) {
        const botMessage = {
          type: 'bot',
          text: response.message || 'Tôi không có phản hồi.',
          tool: response.tool || null,
          timestamp: new Date().toISOString(),
        };

        // If AI response includes product recommendations
        if (response.products && Array.isArray(response.products)) {
          botMessage.products = response.products;
        }

        setMessages((prev) => [...prev, botMessage]);
      } else {
        setMessages((prev) => [...prev, {
          type: 'bot',
          text: `⚠️ ${response.message || 'Có lỗi xảy ra, vui lòng thử lại.'}`,
          timestamp: new Date().toISOString(),
          error: true,
        }]);
      }
    } catch (error) {
      logger.error('Chat error:', error);
      setMessages((prev) => [...prev, {
        type: 'bot',
        text: '🔌 **Không thể kết nối đến dịch vụ AI**\n\nVui lòng kiểm tra kết nối mạng và thử lại sau.',
        timestamp: new Date().toISOString(),
        error: true,
        retryable: true,
        onRetry: () => {
          setInput(userMessage);
          setTimeout(handleSendMessage, 100);
        },
      }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
    // Auto-send after suggestion click
    setTimeout(() => {
      const inputElement = document.querySelector('input[placeholder*="Nhập tin nhắn"]');
      if (inputElement) {
        inputElement.focus();
      }
    }, 100);
  };

  const handleClearConversation = () => {
    if (window.confirm('Bạn có chắc muốn xóa toàn bộ hội thoại? 🗑️')) {
      setMessages([{
        type: 'bot',
        text: 'Xin chào! Tôi là **AI Tư vấn Drinkify** 🧋\n\nBạn cần giúp gì hôm nay?',
        timestamp: new Date().toISOString(),
      }]);
    }
  };

  const suggestions = [
    { text: 'Gợi ý đồ uống hot nhất', icon: '🔥', desc: 'Sản phẩm bán chạy' },
    { text: 'Khuyến mãi hôm nay', icon: '💰', desc: 'Giảm giá đặc biệt' },
    { text: 'Đồ uống dưới 50k', icon: '💵', desc: 'Tiết kiệm ngân sách' },
    { text: 'Tra cứu đơn hàng', icon: '📦', desc: 'Kiểm tra trạng thái' },
  ];

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end gap-4">
      {/* Chat Window */}
      {isOpen && (
        <div className="w-[360px] sm:w-[420px] h-[600px] bg-gradient-to-br from-white via-white to-gray-50 rounded-2xl shadow-2xl flex flex-col border border-primary/20 transition-all duration-300 animate-slideUp overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="size-11 bg-gradient-to-br from-primary via-primary/90 to-primary/80 rounded-full flex items-center justify-center shadow-lg ring-2 ring-primary/20">
                  <span className="material-symbols-outlined text-2xl text-white drop-shadow">smart_toy</span>
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 block h-3.5 w-3.5 rounded-full bg-green-500 border-2 border-white shadow-sm animate-pulse"></span>
              </div>
              <div>
                <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                  AI Tư Vấn Drinkify
                  <span className="text-xs bg-gradient-to-r from-primary/20 to-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">Beta</span>
                </h3>
                <p className="text-xs text-green-600 flex items-center gap-1.5 font-medium">
                  <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                  Đang hoạt động
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleClearConversation}
                className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50"
                title="Xóa hội thoại"
              >
                <span className="material-symbols-outlined !text-xl">delete</span>
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-lg hover:bg-gray-100"
              >
                <span className="material-symbols-outlined !text-xl">close</span>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gradient-to-b from-transparent via-transparent to-gray-50/30 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            {messages.map((message, index) => (
              <ChatMessage key={index} message={message} />
            ))}

            {/* Typing Indicator */}
            {isSending && (
              <div className="flex items-start gap-3 animate-fadeIn">
                <div className="flex-shrink-0 size-8 bg-gradient-to-br from-primary/30 to-primary/10 rounded-full flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-lg text-primary">smart_toy</span>
                </div>
                <TypingIndicator />
              </div>
            )}

            {/* Suggestions */}
            {messages.length <= 1 && !isSending && (
              <div className="flex flex-col gap-3 pt-2 animate-fadeIn">
                <div className="flex items-center gap-2 px-1">
                  <span className="material-symbols-outlined text-primary !text-lg">lightbulb</span>
                  <p className="text-sm font-semibold text-gray-700">Gợi ý cho bạn</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion.text)}
                      className="bg-white border border-primary/20 rounded-xl p-3 text-left hover:bg-gradient-to-br hover:from-primary/5 hover:to-primary/10 hover:border-primary/40 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-2xl group-hover:scale-110 transition-transform">{suggestion.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900 leading-tight">{suggestion.desc}</p>
                          <p className="text-xs text-gray-500 mt-0.5 truncate">{suggestion.text}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-primary/20 bg-white">
            <div className="flex items-end gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isSending}
                maxLength={500}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-transparent text-sm min-h-[44px] px-4 py-3 text-gray-900 placeholder:text-gray-400 transition-all disabled:opacity-50"
                placeholder="Nhập tin nhắn..."
                type="text"
              />
              <button
                onClick={handleSendMessage}
                disabled={isSending || !input.trim()}
                className="bg-gradient-to-r from-primary to-primary/90 text-white rounded-xl h-[44px] w-[44px] flex items-center justify-center hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex-shrink-0"
              >
                <span className="material-symbols-outlined">send</span>
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <p className="text-xs text-gray-400">
                ⌨️ Enter để gửi • Shift+Enter xuống dòng
              </p>
              <p className="text-xs text-gray-400">
                {input.length}/500
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="size-16 bg-gradient-to-r from-primary via-primary/95 to-primary/90 rounded-full flex items-center justify-center text-white shadow-2xl hover:shadow-3xl transition-all hover:scale-110 active:scale-95 relative group ring-4 ring-primary/20 hover:ring-primary/30"
        aria-label="Toggle AI Chat"
      >
        {!isOpen && messages.length > 1 && (
          <span className="absolute -top-1 -right-1 flex h-6 w-6">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-6 w-6 bg-gradient-to-r from-red-500 to-red-600 items-center justify-center text-white text-xs font-bold shadow-lg">
              {Math.min(messages.length - 1, 9)}
            </span>
          </span>
        )}
        <span className="material-symbols-outlined !text-3xl transition-transform group-hover:rotate-12 drop-shadow-md">
          {isOpen ? 'close' : 'chat_bubble'}
        </span>
        {!isOpen && (
          <span className="absolute -top-10 right-0 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">
            💬 Chat với AI
          </span>
        )}
      </button>

      {/* Custom CSS */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .animate-slideUp {
          animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        /* Custom scrollbar */
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }

        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }

        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 3px;
        }

        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
      `}</style>
    </div>
  );
};

export default ChatBot;
