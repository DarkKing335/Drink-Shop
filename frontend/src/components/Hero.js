import React from 'react';

const Hero = ({
  title = 'Ưu đãi mùa hè - Giảm 30% cho trà trái cây',
  subtitle = 'Thưởng thức hương vị sảng khoái, tươi mát cho ngày hè năng động.',
  buttonText = 'Khám phá ngay',
  backgroundImage = 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhT_L-miYHKB1jImCNxwS5RUseqV-C0TLdwHcwKJtvsM1tCBt16PrFPHt3qEpse7Ppd841A8CXlaWXKYyEgytETs45mjbq1g9m9dzIgtXUe0Y5Heq7Y0GKV6vwDcszGVX3zzxXN0utg1N2R4X7jtUB7qK5ik-AdgPZP5cJpok0UWzl0aJiI740MiaZ6NgPSNXgqcOiCLD-7E6ZUKOhhQqkEXCcDX9zL6BbbqTIkz_jSj34rgkEDowVGTiAoAk_T6KJfPhkhjkOR_ly',
  onButtonClick,
}) => {
  return (
    <div className="@container">
      <div className="@[480px]:p-0">
        <div
          className="flex min-h-[480px] flex-col gap-6 bg-cover bg-center bg-no-repeat @[480px]:gap-8 @[480px]:rounded-xl items-center justify-center p-4"
          style={{
            backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.2) 0%, rgba(0, 0, 0, 0.5) 100%), url("${backgroundImage}")`,
          }}
        >
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-white text-4xl font-black leading-tight tracking-[-0.033em] @[480px]:text-5xl @[480px]:font-black @[480px]:leading-tight @[480px]:tracking-[-0.033em]">
              {title}
            </h1>
            <h2 className="text-white text-sm font-normal leading-normal @[480px]:text-base @[480px]:font-normal @[480px]:leading-normal">
              {subtitle}
            </h2>
          </div>
          <button
            onClick={onButtonClick}
            className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 @[480px]:h-12 @[480px]:px-5 bg-primary text-[#0e1b13] text-sm font-bold leading-normal tracking-[0.015em] @[480px]:text-base @[480px]:font-bold @[480px]:leading-normal @[480px]:tracking-[0.015em] hover:bg-opacity-90 transition-colors"
          >
            <span className="truncate">{buttonText}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Hero;
