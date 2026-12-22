import React, { useEffect } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import 'swiper/css/effect-cube';
import 'swiper/css/pagination';
import { EffectCube, Pagination } from 'swiper/modules';

export default function EffectCubeSlider({
  slides = [],
  selectedIndex = 0,
  onSlideChange,
  onSwiper,
  swiperRef,
  className = 'w-full h-full',
  slideClassName = 'relative w-full h-full',
  imageClassName = 'h-full w-full object-contain',
  videoClassName = 'h-full w-full bg-black object-contain',
  altText = 'Slider image',
  renderOverlay,
  fallbackImage,
}) {
  useEffect(() => {
    if (selectedIndex < 0) return;
    swiperRef?.current?.swiper?.slideTo(selectedIndex);
  }, [selectedIndex, swiperRef]);

  const mediaSlides = slides.length
    ? slides
    : [{ url: fallbackImage || '', type: 'image' }];

  return (
    <Swiper
      ref={swiperRef}
      effect="cube"
      grabCursor
      cubeEffect={{
        shadow: true,
        slideShadows: true,
        shadowOffset: 20,
        shadowScale: 0.94,
      }}
      pagination
      modules={[EffectCube, Pagination]}
      onSwiper={onSwiper}
      onSlideChange={(swiper) => onSlideChange?.(swiper.activeIndex)}
      className={className}
    >
      {mediaSlides.map((media, index) => (
        <SwiperSlide key={`${media.url || media.key || 'slide'}-${index}`}>
          <div className={slideClassName}>
            {media.type === 'video' ? (
              <video
                src={media.url}
                controls
                playsInline
                preload="metadata"
                aria-label={`${altText} video ${index + 1}`}
                className={videoClassName}
              />
            ) : media.url ? (
              <img
                src={media.url}
                alt={`${altText} ${index + 1}`}
                className={imageClassName}
              />
            ) : null}
            {renderOverlay?.({ media, index })}
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
