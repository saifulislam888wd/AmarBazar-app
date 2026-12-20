import React, { useEffect, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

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
  enableImageZoom = false,
  zoomScale = 2,
}) {
  useEffect(() => {
    if (selectedIndex < 0) return;
    swiperRef?.current?.swiper?.slideTo(selectedIndex);
  }, [selectedIndex, swiperRef]);

  const mediaSlides = slides.length
    ? slides
    : [{ url: fallbackImage || '', type: 'image' }];
  const [activeZoomIndex, setActiveZoomIndex] = useState(null);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [zoomLevel, setZoomLevel] = useState(1);
  const lastTouchTapRef = useRef({ time: 0, index: null });

  const updateZoomOrigin = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin(`${x}% ${y}%`);
  };

  useEffect(() => {
    setActiveZoomIndex(null);
    setZoomLevel(1);
    setZoomOrigin('50% 50%');
  }, [selectedIndex]);

  return (
    <Swiper
      ref={swiperRef}
      effect="slide"
      grabCursor={false}
      touchStartPreventDefault={false}
      simulateTouch
      onSwiper={onSwiper}
      onSlideChange={(swiper) => onSlideChange?.(swiper.activeIndex)}
      className={className}
      style={{ width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden' }}
    >
      {mediaSlides.map((media, index) => (
        <SwiperSlide
          key={`${media.url || media.key || 'slide'}-${index}`}
          style={{ width: '100%', maxWidth: '100%', overflow: 'hidden' }}
        >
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
                className={`${imageClassName} ${enableImageZoom ? 'cursor-zoom-in touch-manipulation transition-transform duration-150 ease-out' : ''}`}
                style={
                  enableImageZoom && activeZoomIndex === index
                    ? { transform: `scale(${zoomLevel})`, transformOrigin: zoomOrigin }
                    : { transform: 'scale(1)', transformOrigin: '50% 50%' }
                }
                onPointerEnter={(event) => {
                  if (!enableImageZoom) return;
                  setActiveZoomIndex(index);
                  updateZoomOrigin(event);
                }}
                onPointerMove={(event) => {
                  if (!enableImageZoom) return;
                  setActiveZoomIndex(index);
                  updateZoomOrigin(event);
                }}
                onPointerLeave={() => {
                  if (!enableImageZoom) return;
                  setActiveZoomIndex(null);
                  setZoomLevel(1);
                  setZoomOrigin('50% 50%');
                }}
                onWheel={(event) => {
                  if (!enableImageZoom || event.ctrlKey) return;
                  event.preventDefault();
                  setActiveZoomIndex(index);
                  updateZoomOrigin(event);
                  setZoomLevel((current) => {
                    const maxScale = Math.max(1, zoomScale);
                    const next = current + (event.deltaY < 0 ? 0.15 : -0.15);
                    return Math.max(1, Math.min(maxScale, Number(next.toFixed(2))));
                  });
                }}
                onPointerDown={(event) => {
                  if (!enableImageZoom) return;
                  if (event.pointerType === 'mouse') return;
                  const now = Date.now();
                  const previous = lastTouchTapRef.current;
                  if (previous.index === index && now - previous.time < 350) {
                    setActiveZoomIndex((current) => current === index ? null : index);
                    setZoomLevel((current) => activeZoomIndex === index && current > 1 ? 1 : zoomScale);
                    updateZoomOrigin(event);
                  }
                  lastTouchTapRef.current = { time: now, index };
                  setActiveZoomIndex(index);
                  updateZoomOrigin(event);
                }}
                onPointerUp={(event) => {
                  if (!enableImageZoom || event.pointerType !== 'touch') return;
                  event.preventDefault();
                }}
              />
            ) : null}
            {renderOverlay?.({ media, index })}
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
