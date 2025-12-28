import React, { useEffect, useState } from "react";
import { promotionsApi, assetUrl } from "../services/api";
import createLogger from "../utils/logger";
import Toast from "../components/Toast";
import { useFadeIn, useStaggerAnimation } from "../hooks/useGsapAnimation";

const logger = createLogger("PromotionsPage");

// Category definitions
const CATEGORIES = [
  { id: "all", name: "Tất cả", icon: "grid_view" },
  { id: "drinks", name: "Đồ uống", icon: "local_cafe" },
  { id: "food", name: "Thức ăn", icon: "restaurant" },
  { id: "special", name: "Đặc biệt", icon: "star" },
];

// Helper function to format date range
const formatDateRange = (startDate, endDate) => {
  const end = new Date(endDate);
  const now = new Date();

  if (end < now) {
    return "Đã hết hạn";
  }

  const options = { day: "2-digit", month: "2-digit", year: "numeric" };
  return `Áp dụng đến ${end.toLocaleDateString("vi-VN", options)}`;
};

// Helper function to determine category based on promotion data
const determineCategory = (promo) => {
  const title = promo.title?.toLowerCase() || "";

  if (
    title.includes("ship") ||
    title.includes("miễn phí") ||
    title.includes("happy hour")
  ) {
    return "special";
  }
  if (
    title.includes("combo") ||
    title.includes("bánh") ||
    title.includes("thức ăn")
  ) {
    return "food";
  }
  return "drinks";
};

// Helper function to format discount display
const formatDiscount = (discount, discountType) => {
  if (discountType === "percentage") {
    return `${discount}%`;
  }
  return `${discount.toLocaleString("vi-VN")}đ`;
};

const PromotionsPage = () => {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Animation refs
  const contentRef = useFadeIn(0.6);
  const promosRef = useStaggerAnimation(0.1, 0.4);

  // Fetch promotions from backend
  useEffect(() => {
    const fetchPromotions = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await promotionsApi.getPromotions();

        if (response.success && response.data) {
          // Transform backend data to frontend format
          const transformed = response.data.map((promo) => ({
            id: promo._id,
            title: promo.title,
            code: promo.code || "",
            description: promo.description || "",
            discount: promo.discount,
            discountType: promo.discountType || "percentage",
            discountDisplay: formatDiscount(promo.discount, promo.discountType),
            image:
              assetUrl(promo.image) || "https://via.placeholder.com/400x300",
            startDate: new Date(promo.startDate),
            endDate: new Date(promo.endDate),
            validUntil: formatDateRange(promo.startDate, promo.endDate),
            isExpired: new Date() > new Date(promo.endDate),
            category: determineCategory(promo),
            active: promo.active,
            minOrderAmount: promo.minOrderAmount || 0,
            maxDiscount: promo.maxDiscount,
          }));

          setPromotions(transformed);
          logger.info("Loaded promotions from backend:", transformed.length);
        } else {
          throw new Error("Invalid response format");
        }
      } catch (error) {
        logger.error("Failed to fetch promotions:", error);
        setError("Không thể tải khuyến mãi. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };

    fetchPromotions();
  }, []);

  // Filter promotions by category
  const filteredPromotions =
    selectedCategory === "all"
      ? promotions
      : promotions.filter((p) => p.category === selectedCategory);

  // Handle copy promo code
  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setToastMessage(`Đã sao chép mã "${code}"!`);
      setShowToast(true);
      logger.info("Promo code copied:", code);
    } catch (error) {
      logger.error("Failed to copy code:", error);
      setToastMessage("Không thể sao chép mã. Vui lòng thử lại!");
      setShowToast(true);
    }
  };

  // Handle retry
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <main className="flex-grow">
      <div ref={contentRef} className="container mx-auto px-4 py-8 space-y-12">
        {/* Hero Banner */}
        <div
          className="relative rounded-xl overflow-hidden min-h-[360px] md:min-h-[400px] flex flex-col justify-center items-center text-center p-6 bg-cover bg-center"
          style={{
            backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.5) 100%), url("https://lh3.googleusercontent.com/aida-public/AB6AXuCa3AQSahnZ3IsBMBieaGtiAkq3JmMYe93_dGTv64UjAP5ZTdHQrXJe2do3rEVz93uh73XCIw5d-zp0l1kcLKvEFtzscnQ8wy1Keo2CBJZxXg_OzaNhhpzBGAWdw5dY7eIQfmoc3ip-mp10lGZh4-r5e2TGHxtSaEhZZ7bgFLKwzjxWoOw3U7nNjSidmG8C3Sry8epHjeNcL4q5LK0ReCAWvXLI3CmspnS1S00JJ88F-q7SikMVLj7cwKtIbfwCrW2tRrxDqoTEFDvp")`,
          }}
        >
          <h1 className="text-white text-4xl md:text-5xl font-black leading-tight tracking-tighter mb-4">
            Ưu Đãi Đặc Biệt
          </h1>
          <p className="text-white text-base md:text-lg max-w-2xl">
            Khám phá các chương trình khuyến mãi hấp dẫn nhất từ Drinkify. Đừng
            bỏ lỡ cơ hội thưởng thức đồ uống yêu thích với giá tốt nhất!
          </p>
        </div>

        {/* Category Filters */}
        {!loading && !error && (
          <div className="flex flex-wrap gap-3">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-300 ${
                  selectedCategory === category.id
                    ? "bg-primary text-[#0e1b13] scale-105"
                    : "bg-white text-[#0e1b13] border border-gray-200 hover:border-primary hover:bg-primary/10"
                }`}
              >
                <span className="material-symbols-outlined !text-lg">
                  {category.icon}
                </span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center py-20">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 font-medium">
                Đang tải khuyến mãi...
              </p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <span className="material-symbols-outlined text-8xl text-red-400 mb-4">
              error
            </span>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Có lỗi xảy ra
            </h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={handleRetry}
              className="px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90 transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Promotions Grid */}
        {!loading && !error && (
          <section>
            <h2 className="text-[#0e1b13] text-[22px] font-bold leading-tight tracking-[-0.015em] pb-6">
              {selectedCategory === "all"
                ? "Tất Cả Khuyến Mãi"
                : CATEGORIES.find((c) => c.id === selectedCategory)?.name}
              {` (${filteredPromotions.length})`}
            </h2>

            {filteredPromotions.length > 0 ? (
              <div
                ref={promosRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {filteredPromotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-col rounded-xl overflow-hidden bg-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300 relative"
                  >
                    {/* Expired/Active Badge */}
                    <div className="absolute top-4 right-4 z-10">
                      {promo.isExpired ? (
                        <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                          Hết hạn
                        </span>
                      ) : (
                        <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                          Đang áp dụng
                        </span>
                      )}
                    </div>

                    {/* Promotion Content */}
                    <div className="p-6 flex flex-col flex-grow">
                      {/* Title with Discount Badge */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-xl font-bold text-[#0e1b13]">
                          {promo.title}
                        </h3>
                        <span className="bg-primary/20 text-primary font-bold text-sm px-2 py-1 rounded whitespace-nowrap">
                          Giảm {promo.discountDisplay}
                        </span>
                      </div>

                      {/* Valid Until */}
                      <p className="text-sm text-[#4e976b] mb-3 flex items-center gap-2">
                        <span className="material-symbols-outlined !text-base">
                          calendar_today
                        </span>
                        <span>{promo.validUntil}</span>
                      </p>

                      {/* Promo Code */}
                      {promo.code && (
                        <div className="mb-4 p-3 bg-primary/10 rounded-lg border-2 border-dashed border-primary/30">
                          <p className="text-xs text-[#4e976b] mb-1">
                            Mã khuyến mãi
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <code className="text-lg font-bold text-primary">
                              {promo.code}
                            </code>
                            <button
                              onClick={() => handleCopyCode(promo.code)}
                              className="flex items-center gap-1 px-3 py-1 bg-primary text-[#0e1b13] rounded text-sm font-medium hover:bg-opacity-90 transition-colors"
                            >
                              <span className="material-symbols-outlined !text-sm">
                                content_copy
                              </span>
                              <span>Sao chép</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Description */}
                      <p className="text-[#0e1b13]/80 mb-4 flex-grow">
                        {promo.description}
                      </p>

                      {/* Min Order Amount */}
                      {promo.minOrderAmount > 0 && (
                        <p className="text-xs text-gray-500 mb-4">
                          * Áp dụng cho đơn hàng từ{" "}
                          {promo.minOrderAmount.toLocaleString("vi-VN")}đ
                        </p>
                      )}

                      {/* Action Button */}
                      <button
                        disabled={promo.isExpired}
                        className={`mt-auto flex w-full min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 text-sm font-bold leading-normal tracking-[0.015em] transition-colors ${
                          promo.isExpired
                            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                            : "bg-primary text-[#0e1b13] hover:bg-opacity-90"
                        }`}
                      >
                        <span className="truncate">
                          {promo.isExpired ? "Đã hết hạn" : "Áp dụng ngay"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">
                  search_off
                </span>
                <p className="text-xl text-gray-600">
                  Không có khuyến mãi nào trong danh mục này
                </p>
              </div>
            )}
          </section>
        )}

        {/* Toast Notification */}
        {showToast && (
          <Toast
            message={toastMessage}
            type="success"
            onClose={() => setShowToast(false)}
          />
        )}
      </div>
    </main>
  );
};

export default PromotionsPage;
