import { useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { Swiper } from 'swiper/react';
import { Autoplay, FreeMode } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/navigation';

// Reusable Swiper Section with Dynamic Conditional Navigation Arrows
const SwiperSectionWithArrows = ({ title, icon, action, children, className = "", onTitleClick, autoplay = false, loop = false, speed = 700 }) => {
  const [swiperInstance, setSwiperInstance] = useState(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const updateArrowState = (swiper) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  return (
    <div className={`relative ${className}`}>
      {title && (
        <div className="flex items-center justify-between mb-4">
          <h3
            onClick={onTitleClick}
            className={`text-xl sm:text-2xl font-bold text-slate-800 flex items-center gap-2 ${onTitleClick ? 'cursor-pointer transition hover:text-orange-600' : ''}`}
          >
            {icon && <span className="text-orange-500">{icon}</span>} {title}
          </h3>
          {action}
        </div>
      )}

      {/* Left Arrow - Hidden if at the very beginning */}
      {!isBeginning && (
        <button
          type="button"
          onClick={() => swiperInstance?.slidePrev()}
          className="absolute -left-3 sm:-left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-white/80 backdrop-blur-md text-slate-700 shadow-lg border border-white/80 rounded-full flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 transition-all duration-200"
          aria-label="Previous slide"
        >
          <FaChevronLeft size={14} />
        </button>
      )}

      {/* Right Arrow - Hidden if at the very end */}
      {!isEnd && (
        <button
          type="button"
          onClick={() => swiperInstance?.slideNext()}
          className="absolute -right-3 sm:-right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-white/80 backdrop-blur-md text-slate-700 shadow-lg border border-white/80 rounded-full flex items-center justify-center hover:bg-orange-50 hover:text-orange-600 transition-all duration-200"
          aria-label="Next slide"
        >
          <FaChevronRight size={14} />
        </button>
      )}

      <Swiper
        modules={autoplay ? [FreeMode, Autoplay] : [FreeMode]}
        freeMode={true}
        autoplay={autoplay ? { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
        loop={loop}
        speed={speed}
        spaceBetween={16}
        slidesPerView="auto"
        onSwiper={(swiper) => {
          setSwiperInstance(swiper);
          updateArrowState(swiper);
        }}
        onSlideChange={(swiper) => {
          updateArrowState(swiper);
        }}
        onReachBeginning={(swiper) => updateArrowState(swiper)}
        onReachEnd={(swiper) => updateArrowState(swiper)}
        className="w-full py-2"
      >
        {children}
      </Swiper>
    </div>
  );
};

export default SwiperSectionWithArrows;
