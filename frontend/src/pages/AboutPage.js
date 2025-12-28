import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { assetUrl } from "../services/api";

// Register ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

const AboutPage = () => {
  // Refs for animated elements
  const heroRef = useRef(null);
  const storyTitleRef = useRef(null);
  const storyTextRef = useRef(null);
  const storyImageRef = useRef(null);
  const missionRef = useRef(null);
  const visionRef = useRef(null);
  const valuesTitleRef = useRef(null);
  const valuesCardsRef = useRef([]);
  const timelineTitleRef = useRef(null);
  const timelineItemsRef = useRef([]);
  const teamTitleRef = useRef(null);
  const teamMembersRef = useRef([]);

  useEffect(() => {
    // Hero section - fade in on load
    if (heroRef.current) {
      gsap.fromTo(
        heroRef.current,
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 1, ease: "power3.out" }
      );
    }

    // Story section animations
    if (storyTitleRef.current) {
      gsap.fromTo(
        storyTitleRef.current,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: storyTitleRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (storyTextRef.current) {
      gsap.fromTo(
        storyTextRef.current,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          delay: 0.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: storyTextRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (storyImageRef.current) {
      gsap.fromTo(
        storyImageRef.current,
        { opacity: 0, x: -100 },
        {
          opacity: 1,
          x: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: storyImageRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (missionRef.current) {
      gsap.fromTo(
        missionRef.current,
        { opacity: 0, x: 100 },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: missionRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (visionRef.current) {
      gsap.fromTo(
        visionRef.current,
        { opacity: 0, x: 100 },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          delay: 0.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: visionRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    // Core values
    if (valuesTitleRef.current) {
      gsap.fromTo(
        valuesTitleRef.current,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: valuesTitleRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (valuesCardsRef.current.length > 0) {
      gsap.fromTo(
        valuesCardsRef.current,
        { opacity: 0, y: 60, scale: 0.9 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.2,
          ease: "back.out(1.4)",
          scrollTrigger: {
            trigger: valuesCardsRef.current[0],
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    // Timeline
    if (timelineTitleRef.current) {
      gsap.fromTo(
        timelineTitleRef.current,
        { opacity: 0, x: -80 },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: timelineTitleRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (timelineItemsRef.current.length > 0) {
      gsap.fromTo(
        timelineItemsRef.current,
        { opacity: 0, x: 80 },
        {
          opacity: 1,
          x: 0,
          duration: 0.6,
          stagger: 0.15,
          ease: "power2.out",
          scrollTrigger: {
            trigger: timelineItemsRef.current[0],
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    // Team
    if (teamTitleRef.current) {
      gsap.fromTo(
        teamTitleRef.current,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: teamTitleRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    if (teamMembersRef.current.length > 0) {
      gsap.fromTo(
        teamMembersRef.current,
        { opacity: 0, y: 80, scale: 0.8 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          stagger: 0.2,
          ease: "back.out(1.2)",
          scrollTrigger: {
            trigger: teamMembersRef.current[0],
            start: "top 80%",
            once: true,
          },
        }
      );
    }

    // Cleanup
    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <main className="flex-1">
      <div className="layout-content-container flex flex-col w-full max-w-5xl mx-auto flex-1 px-4">
        {/* Hero Section */}
        <section className="w-full @container">
          <div className="@[480px]:p-4">
            <div
              ref={heroRef}
              className="flex min-h-[480px] flex-col gap-6 bg-cover bg-center bg-no-repeat @[480px]:gap-8 @[480px]:rounded-xl items-center justify-center p-4 text-center"
              style={{
                backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.5) 100%), url("https://lh3.googleusercontent.com/aida-public/AB6AXuDSgatjslLsCRJXZE97VexSSODeb5O0TVL3LRXyvCdYMKxUcQpxm8T3vdCshDZCbf_MSGwr4zJ4cEJQYgfFxXDvdO_TKzJF6LAtLP1h39GlCDJO0CWMUgcOsD2le65fQVqFGr8IowZDkspTaLgSrA8rSEFfnoyBzRym8EuqX-SwgRuvUf6S4m__u6-gpazOs7Om74Cqv40TOr3WYV4OtLTAYX244bOosgz_BI-bUa85ZdbQFdWZE4FZa7Jvzxo9cYqUNcucUN5HI1Bt")`,
              }}
            >
              <div className="flex flex-col gap-2">
                <h1 className="text-white text-4xl font-black leading-tight tracking-[-0.033em] @[480px]:text-5xl @[480px]:font-black @[480px]:leading-tight @[480px]:tracking-[-0.033em]">
                  Câu Chuyện Đằng Sau Mỗi Ly Đồ Uống
                </h1>
                <h2 className="text-white text-sm font-normal leading-normal @[480px]:text-base @[480px]:font-normal @[480px]:leading-normal max-w-2xl mx-auto">
                  Khám phá hành trình của chúng tôi từ những hạt cà phê đầu tiên
                  đến ly nước mát lạnh trao tay bạn.
                </h2>
              </div>
              <Link to="/products">
                <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 @[480px]:h-12 @[480px]:px-5 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] @[480px]:text-base @[480px]:font-bold @[480px]:leading-normal @[480px]:tracking-[0.015em] hover:opacity-90 transition-opacity">
                  <span className="truncate">Khám Phá Thực Đơn</span>
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="flex flex-col gap-10 px-4 py-16 @container">
          <div className="flex flex-col gap-4 text-center items-center">
            <h1
              ref={storyTitleRef}
              className="text-[#0e1b13] tracking-light text-[32px] font-bold leading-tight @[480px]:text-4xl @[480px]:font-black @[480px]:leading-tight @[480px]:tracking-[-0.033em] max-w-[720px]"
            >
              Câu Chuyện Của Chúng Tôi
            </h1>
            <p
              ref={storyTextRef}
              className="text-[#4e976b] text-base font-normal leading-normal max-w-[720px]"
            >
              Bắt nguồn từ niềm đam mê với những nguyên liệu tự nhiên và mong
              muốn tạo ra một không gian nơi mọi người có thể kết nối, thương
              hiệu của chúng tôi đã ra đời. Chúng tôi tin rằng mỗi ly đồ uống
              đều mang một câu chuyện riêng, và chúng tôi ở đây để kể cho bạn
              nghe câu chuyện đó.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div
              ref={storyImageRef}
              className="w-full bg-center bg-no-repeat aspect-square bg-cover rounded-xl"
              style={{
                backgroundImage: `url("https://lh3.googleusercontent.com/aida-public/AB6AXuDBgwCrBF3bb1JG11mzqy6l4eSZ6QdTIV10jBhzgZ7ib9ROiiDkBZgaejaWDu5SMXwL2rtMzr-kaZh6Qncy6xadfnapj-5aZ4Ymx1fOo2jt10FQBYoK-m0vr0uqng05-pCFsWizeWwLxfNqRYIn62rzmbFN9_RG9ZBeOTg2_VBBiBosb3DI6red_FHzX5QLe8sX3y45PENCKU7B3mmFpSm80du1kUgtX2qijRb9atkOs4NMtu1dSlDvIfGp4JpTO-AIz7144WqO3yp9")`,
              }}
            ></div>
            <div className="flex flex-col gap-6">
              <div ref={missionRef}>
                <h3 className="text-[#0e1b13] text-xl font-bold leading-normal">
                  Sứ Mệnh
                </h3>
                <p className="text-[#4e976b] text-base font-normal leading-normal mt-2">
                  Mang đến những sản phẩm chất lượng cao nhất từ nguồn nguyên
                  liệu tươi sạch, được tuyển chọn kỹ lưỡng, đồng thời xây dựng
                  một cộng đồng bền vững nơi mọi người có thể tìm thấy niềm vui
                  và sự sẻ chia.
                </p>
              </div>
              <div ref={visionRef}>
                <h3 className="text-[#0e1b13] text-xl font-bold leading-normal">
                  Tầm Nhìn
                </h3>
                <p className="text-[#4e976b] text-base font-normal leading-normal mt-2">
                  Trở thành thương hiệu đồ uống được yêu thích, là điểm đến quen
                  thuộc và là nơi mọi người tìm thấy sự kết nối chân thành qua
                  từng sản phẩm và không gian mà chúng tôi tạo ra.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Values Section */}
        <section className="flex flex-col gap-6 py-16 bg-gray-100 rounded-xl">
          <h2
            ref={valuesTitleRef}
            className="text-[#0e1b13] tracking-light text-[32px] font-bold leading-tight text-center px-4"
          >
            Giá Trị Cốt Lõi
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            <div
              ref={(el) => (valuesCardsRef.current[0] = el)}
              className="flex flex-1 gap-4 rounded-lg border border-[#d0e7d9] bg-background-light p-6 flex-col text-center items-center"
            >
              <span className="material-symbols-outlined text-primary text-4xl">
                eco
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-[#0e1b13] text-lg font-bold leading-tight">
                  Nguyên Liệu Tươi
                </h3>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Chúng tôi cam kết sử dụng những nguyên liệu tự nhiên và tươi
                  ngon nhất trong từng sản phẩm.
                </p>
              </div>
            </div>
            <div
              ref={(el) => (valuesCardsRef.current[1] = el)}
              className="flex flex-1 gap-4 rounded-lg border border-[#d0e7d9] bg-background-light p-6 flex-col text-center items-center"
            >
              <span className="material-symbols-outlined text-primary text-4xl">
                favorite
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-[#0e1b13] text-lg font-bold leading-tight">
                  Đam Mê Sáng Tạo
                </h3>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Đội ngũ của chúng tôi không ngừng sáng tạo để mang đến những
                  hương vị độc đáo và trải nghiệm mới mẻ.
                </p>
              </div>
            </div>
            <div
              ref={(el) => (valuesCardsRef.current[2] = el)}
              className="flex flex-1 gap-4 rounded-lg border border-[#d0e7d9] bg-background-light p-6 flex-col text-center items-center"
            >
              <span className="material-symbols-outlined text-primary text-4xl">
                groups
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-[#0e1b13] text-lg font-bold leading-tight">
                  Kết Nối Cộng Đồng
                </h3>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Chúng tôi mong muốn tạo ra một không gian ấm cúng, nơi mọi
                  người có thể gặp gỡ và chia sẻ.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline Section */}
        <section className="flex flex-col md:flex-row gap-10 px-4 py-16 items-center">
          <div
            ref={timelineTitleRef}
            className="w-full md:w-1/3 text-center md:text-left"
          >
            <h2 className="text-[#0e1b13] tracking-light text-[32px] font-bold leading-tight">
              Hành Trình Phát Triển
            </h2>
            <p className="text-[#4e976b] text-base font-normal leading-normal mt-2">
              Từ một ý tưởng nhỏ, chúng tôi đã không ngừng lớn mạnh và phát
              triển.
            </p>
          </div>
          <div className="w-full md:w-2/3">
            <div className="grid grid-cols-[auto_1fr] gap-x-4">
              {/* Timeline Item 1 */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center size-10 rounded-full bg-primary/20 text-primary">
                  <span className="material-symbols-outlined">flag</span>
                </div>
                <div className="w-px bg-[#d0e7d9] grow"></div>
              </div>
              <div
                ref={(el) => (timelineItemsRef.current[0] = el)}
                className="flex flex-1 flex-col pb-8"
              >
                <p className="text-[#4e976b] text-sm font-medium leading-normal">
                  2018
                </p>
                <p className="text-[#0e1b13] text-base font-bold leading-normal">
                  Thành Lập
                </p>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Thương hiệu ra đời với cửa hàng đầu tiên, một quầy bar nhỏ ấm
                  cúng.
                </p>
              </div>

              {/* Timeline Item 2 */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center size-10 rounded-full bg-primary/20 text-primary">
                  <span className="material-symbols-outlined">storefront</span>
                </div>
                <div className="w-px bg-[#d0e7d9] grow"></div>
              </div>
              <div
                ref={(el) => (timelineItemsRef.current[1] = el)}
                className="flex flex-1 flex-col pb-8"
              >
                <p className="text-[#4e976b] text-sm font-medium leading-normal">
                  2020
                </p>
                <p className="text-[#0e1b13] text-base font-bold leading-normal">
                  Ra Mắt Dòng Sản Phẩm Mới
                </p>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Giới thiệu dòng trà trái cây đặc trưng, nhanh chóng trở thành
                  best-seller.
                </p>
              </div>

              {/* Timeline Item 3 */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center size-10 rounded-full bg-primary/20 text-primary">
                  <span className="material-symbols-outlined">celebration</span>
                </div>
                <div className="w-px bg-[#d0e7d9] grow"></div>
              </div>
              <div
                ref={(el) => (timelineItemsRef.current[2] = el)}
                className="flex flex-1 flex-col pb-8"
              >
                <p className="text-[#4e976b] text-sm font-medium leading-normal">
                  2022
                </p>
                <p className="text-[#0e1b13] text-base font-bold leading-normal">
                  Mở Rộng Chi Nhánh
                </p>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Khai trương chi nhánh thứ 5, đánh dấu một cột mốc quan trọng
                  trong sự phát triển.
                </p>
              </div>

              {/* Timeline Item 4 */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center size-10 rounded-full bg-primary/20 text-primary">
                  <span className="material-symbols-outlined">
                    rocket_launch
                  </span>
                </div>
              </div>
              <div
                ref={(el) => (timelineItemsRef.current[3] = el)}
                className="flex flex-1 flex-col"
              >
                <p className="text-[#4e976b] text-sm font-medium leading-normal">
                  2024
                </p>
                <p className="text-[#0e1b13] text-base font-bold leading-normal">
                  Hướng Tới Tương Lai
                </p>
                <p className="text-[#4e976b] text-sm font-normal leading-normal">
                  Tiếp tục đổi mới, phát triển sản phẩm và mở rộng cộng đồng yêu
                  thích thương hiệu.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="flex flex-col gap-10 px-4 py-16 text-center">
          <div className="flex flex-col gap-4">
            <h2
              ref={teamTitleRef}
              className="text-[#0e1b13] tracking-light text-[32px] font-bold leading-tight"
            >
              Gặp Gỡ Đội Ngũ
            </h2>
            <p className="text-[#4e976b] text-base font-normal leading-normal max-w-[720px] mx-auto">
              Chúng tôi là những con người có cùng niềm đam mê, cùng nhau tạo
              nên những sản phẩm tuyệt vời nhất.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Team Member 1 */}
            <div
              ref={(el) => (teamMembersRef.current[0] = el)}
              className="flex flex-col items-center gap-4"
            >
              <div
                className="w-40 h-40 rounded-full bg-center bg-no-repeat bg-cover"
                style={{
                  backgroundImage: `url("${assetUrl(
                    "/uploads/avatars/CEO.jpg"
                  )}")`,
                }}
              ></div>
              <div>
                <p className="text-[#0e1b13] text-lg font-bold leading-normal">
                  Lê Minh Anh
                </p>
                <p className="text-primary text-sm font-medium leading-normal">
                  Nhà Sáng Lập & CEO
                </p>
                <p className="text-[#4e976b] text-sm font-normal italic leading-normal mt-2">
                  "Mỗi sản phẩm là một lời tri ân đến thiên nhiên và những người
                  thưởng thức."
                </p>
              </div>
            </div>

            {/* Team Member 2 */}
            <div
              ref={(el) => (teamMembersRef.current[1] = el)}
              className="flex flex-col items-center gap-4"
            >
              <div
                className="w-40 h-40 rounded-full bg-center bg-no-repeat bg-cover"
                style={{
                  backgroundImage: `url("${assetUrl(
                    "/uploads/avatars/Head of Product.jpg"
                  )}")`,
                }}
              ></div>
              <div>
                <p className="text-[#0e1b13] text-lg font-bold leading-normal">
                  Trần Tuấn Kiệt
                </p>
                <p className="text-primary text-sm font-medium leading-normal">
                  Trưởng Phòng Phát Triển Sản Phẩm
                </p>
                <p className="text-[#4e976b] text-sm font-normal italic leading-normal mt-2">
                  "Sự sáng tạo không giới hạn là chìa khóa để tạo ra hương vị
                  độc đáo."
                </p>
              </div>
            </div>

            {/* Team Member 3 */}
            <div
              ref={(el) => (teamMembersRef.current[2] = el)}
              className="flex flex-col items-center gap-4"
            >
              <div
                className="w-40 h-40 rounded-full bg-center bg-no-repeat bg-cover"
                style={{
                  backgroundImage: `url("${assetUrl(
                    "/uploads/avatars/Chief Technology Officer.jpg"
                  )}")`,
                }}
              ></div>
              <div>
                <p className="text-[#0e1b13] text-lg font-bold leading-normal">
                  Nguyễn Ngọc Hà
                </p>
                <p className="text-primary text-sm font-medium leading-normal">
                  Quản Lý Vận Hành
                </p>
                <p className="text-[#4e976b] text-sm font-normal italic leading-normal mt-2">
                  "Chúng tôi chăm chút từng chi tiết để mang lại trải nghiệm tốt
                  nhất cho bạn."
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default AboutPage;
