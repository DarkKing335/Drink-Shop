import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Hero from '../components/Hero';
import ProductCard from '../components/ProductCard';
import { productsApi, assetUrl } from '../services/api';
import createLogger from '../utils/logger';
import { useFadeIn, useStaggerAnimation } from '../hooks/useGsapAnimation';

const logger = createLogger('HomePage');

const PROMO_IMAGE_1 =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCa3AQSahnZ3IsBMBieaGtiAkq3JmMYe93_dGTv64UjAP5ZTdHQrXJe2do3rEVz93uh73XCIw5d-zp0l1kcLKvEFtzscnQ8wy1Keo2CBJZxXg_OzaNhhpzBGAWdw5dY7eIQfmoc3ip-mp10lGZh4-r5e2TGHxtSaEhZZ7bgFLKwzjxWoOw3U7nNjSidmG8C3Sry8epHjeNcL4q5LK0ReCAWvXLI3CmspnS1S00JJ88F-q7SikMVLj7cwKtIbfwCrW2tRrxDqoTEFDvp';

const PROMO_IMAGE_2 =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDPFXIrLt4oJtwBW4o8AoTs10ug27UM-IOcyGutraZy41m4SaHQIR-85P47KyXZPpajLj3QnZQJ76nIyE9Ozvf577p2yZ44DYC25WWGrvuNs9yvs0C2J2vwRQ49uiHVCFouGKPasY9FIICzqJ9vlJaLqyiX9Zns_NpENsix3sTHU7vAOEZ2GK1RQ7IjP4-RXYLUUol7vPNIV73qvBZgc3mDVh7OK3F7MFtuyfHG2SZTBR0rtCa7QF0ZuJUZ05mk9F-c5iuFn6T2P5F1';

const MENU_CATEGORIES = [
  {
    id: 'coffee',
    name: 'Cà Phê',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7Pp7EeHk_nZRO0jdLkQ9PeK2jngd2GtxRXB1veDYgVIjqSmFxsgKOflqtTPkObaGRSvUMESHRLHBCCQHlcwt94H9-R1bncd86oZmB-2dxeEwyBZFl6wRwMv9iXqRbt78eADnmogeN3IyXKWOvW-fohygAJ5Cx7lW9pLyLvvil7-G3J62ojCjBnAHNg5svKWKocnRsWiDNw-hvND0-Ipc5ksYxdY26leqrds0Ct2jZwspVlYpyn1y2Xbyh3qhgBXpr4NWzViinLtP5',
  },
  {
    id: 'milk-tea',
    name: 'Trà Sữa',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAsPJ7TqGIacLOkJ3ZAUgdU-YXKwKu71ROXizXbl-ny5x-oBp28Q3WmxMSWTdVBNO1tR-CRYxQvKIsXQmji4WPk6IGyWzusYwjXzrRP4xOEcC_RdBa0I_s8216mton13i2JXH1bRbGHDpsvXm-WeR5FdQs39l_FQ4C6pfYuYDvkdwK47U65u_Wtkalohn1rrPwmwGgQ5JghdOXUX0ETvzBwOoucMdzG1j6e6Ixpeshrmk3nWCp85gaJEuRfilvvaZ0ANBq_8ucT4rYE',
  },
  {
    id: 'juice',
    name: 'Nước Ép',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBAwnB4PSmYOzj63KQS1u1R_lWy_Ylwy2lomS8k-UfhVnOERV6w5VyBrcecL1fl-EtF91ptzNHcu9DKByxBrZdAzIFHNuA3Syqd5cjx4mG15CFUN1VXTzlpTsYdsUeY22zKUdkA0OJ53GymY9k2KjefdGxIOKB9CoOzZAxDlMLWyJql1GnqwiCBTS5BN_m4k4ZoDqSWi0IWaNQ0ybuUxYo804KwwKXd5Au1VmEZFsW3dx0kgyCs2jfGK5I3d43i44HLgyy3J_pSrfWq',
  },
  {
    id: 'smoothie',
    name: 'Đá Xay',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuConthDvl5839bgxgClKkZhQypiSJON_SFXIlEp4dHYpYVHw_6timz7CE8iXVS1hjm02SIh6ZbMtBkxbUQ30-jyv9rTaHh0OBk7gzLXCFuafgWPe0UVpzap-TxPpNOfwua8bHuVLpGC25inRKV0s4rFDJd3UDhpEgxh2BFa9vfLRoF9Vz7d5LBZNcQHeUXUTkn02wPjGd84Rv64FwWCQtfgzprM5NUl8xCDepH9UGuW1Wgp0aYDnhVDSiHEQuCJbzbzHFm-mcuooyuM',
  },
];

const HomePage = () => {
  const [newProducts, setNewProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  // Animation refs
  const heroRef = useFadeIn(0.6);
  const productsRef = useStaggerAnimation(0.1, 0.4);
  const promosRef = useStaggerAnimation(0.15, 0.5);
  const categoriesRef = useStaggerAnimation(0.1, 0.4);

  useEffect(() => {
    const fetchNewProducts = async () => {
      try {
        setLoading(true);
        const response = await productsApi.getProducts({ limit: 8 });
        if (response.success) {
          const products = response.data.map((p) => ({
            id: p._id,
            name: p.name,
            description: p.description,
            price: `${Number(p.price).toLocaleString('vi-VN')}đ`,
            rawPrice: p.price,
            image: assetUrl(p.image),
            imageAlt: p.name,
            category: p.category,
            inStock: p.inStock,
            featured: p.featured,
          }));
          setNewProducts(products);
          logger.info('Loaded products from backend:', products.length);
        }
      } catch (error) {
        logger.error('Failed to fetch products:', error);
        // Don't reset to fallback - keep empty to show error state
      } finally {
        setLoading(false);
      }
    };

    fetchNewProducts();
  }, []);

  const handleHeroClick = () => {
    navigate('/products');
  };

  const handleCategoryClick = (categoryId) => {
    navigate(`/products?category=${categoryId}`);
  };

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <main className="flex-grow">
      <div className="container mx-auto px-4 py-8 space-y-12">
        {/* Hero Section */}
        <div ref={heroRef}>
          <Hero onButtonClick={handleHeroClick} />
        </div>

        {/* New Products Section */}
        <section>
          <h2 className="text-[#0e1b13] text-[22px] font-bold leading-tight tracking-[-0.015em] px-0 pb-3 pt-5">
            Sản phẩm mới
          </h2>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="text-gray-600">Đang tải sản phẩm...</p>
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && newProducts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <span className="material-symbols-outlined text-6xl text-gray-400">error</span>
              <p className="text-gray-600 text-lg">Không thể tải sản phẩm</p>
              <button
                onClick={handleRetry}
                className="px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90 transition-colors"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Products Grid */}
          {!loading && newProducts.length > 0 && (
            <div className="flex overflow-x-auto [-ms-scrollbar-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4">
              <div ref={productsRef} className="flex items-stretch p-0 gap-4">
                {newProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    description={product.description}
                    price={product.price}
                    rawPrice={product.rawPrice}
                    image={product.image}
                    imageAlt={product.imageAlt}
                    category={product.category}
                    inStock={product.inStock}
                    featured={product.featured}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* View All Products Button */}
          <div className="flex justify-center mt-6">
            <Link
              to="/products"
              className="flex items-center gap-2 px-6 py-3 bg-primary text-[#0e1b13] font-bold rounded-lg hover:bg-opacity-90 transition-colors"
            >
              <span>Xem tất cả sản phẩm</span>
              <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
          </div>
        </section>

        {/* Promotions Section */}
        <section>
          <h2 className="text-[#0e1b13] text-[22px] font-bold leading-tight tracking-[-0.015em] px-0 pb-3 pt-5">
            Khuyến mãi hấp dẫn
          </h2>
          <div ref={promosRef} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Promo 1 */}
            <div
              className="bg-cover bg-center flex flex-col items-stretch justify-end rounded-xl pt-[132px]"
              style={{
                backgroundImage: `linear-gradient(0deg, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0) 100%), url(${PROMO_IMAGE_1})`,
              }}
            >
              <div className="flex w-full flex-col sm:flex-row items-start sm:items-end justify-between gap-4 p-4">
                <div className="flex max-w-[440px] flex-1 flex-col gap-1">
                  <p className="text-white tracking-light text-2xl font-bold leading-tight max-w-[440px]">
                    Happy Hour: Mua 1 Tặng 1
                  </p>
                  <p className="text-white text-base font-medium leading-normal">
                    Áp dụng từ 14h-16h hàng ngày. Đừng bỏ lỡ!
                  </p>
                </div>
                <Link to="/promotions">
                  <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors">
                    <span className="truncate">Xem chi tiết</span>
                  </button>
                </Link>
              </div>
            </div>

            {/* Promo 2 */}
            <div
              className="bg-cover bg-center flex flex-col items-stretch justify-end rounded-xl pt-[132px]"
              style={{
                backgroundImage: `linear-gradient(0deg, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0) 100%), url(${PROMO_IMAGE_2})`,
              }}
            >
              <div className="flex w-full flex-col sm:flex-row items-start sm:items-end justify-between gap-4 p-4">
                <div className="flex max-w-[440px] flex-1 flex-col gap-1">
                  <p className="text-white tracking-light text-2xl font-bold leading-tight max-w-[440px]">
                    Miễn phí vận chuyển
                  </p>
                  <p className="text-white text-base font-medium leading-normal">
                    Cho tất cả đơn hàng từ 100.000đ.
                  </p>
                </div>
                <Link to="/checkout">
                  <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] hover:bg-opacity-90 transition-colors">
                    <span className="truncate">Đặt hàng ngay</span>
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Menu Categories */}
        <section>
          <h2 className="text-[#0e1b13] text-[22px] font-bold leading-tight tracking-[-0.015em] px-0 pb-3 pt-5">
            Khám phá thực đơn
          </h2>
          <div ref={categoriesRef} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {MENU_CATEGORIES.map((category) => (
              <div
                key={category.id}
                onClick={() => handleCategoryClick(category.id)}
                className="group relative rounded-xl overflow-hidden cursor-pointer"
              >
                <img
                  className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                  src={category.image}
                  alt={category.name}
                />
                <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
                  <h3 className="text-white text-xl font-bold">{category.name}</h3>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default HomePage;
