import { useEffect, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination, EffectCoverflow, EffectFade } from 'swiper/modules';
import { Gift } from 'lucide-react';
import { CategoryImageCard } from '../categories/CategoryProductsSection';
import SwiperSectionWithArrows from '../../../app/Customer/SwiperSectionWithArrows';
import { loadGiftOffers } from './giftOffersCache';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import 'swiper/css/effect-fade';
import 'swiper/css/effect-coverflow';

let lastActiveSlide = 0;

const getGiftMedia = (gift) => {
  const galleryMedia = Array.isArray(gift?.gallery) ? gift.gallery : [];
  return galleryMedia[0] || (gift?.image ? { url: gift.image, type: 'image' } : null);
};

const GiftMedia = ({ gift }) => {
  const media = getGiftMedia(gift);

  if (!media?.url) {
    return <div className="absolute inset-0 bg-slate-200" />;
  }
  if (media.type === 'video') {
    return (
      <video
        src={media.url}
        muted
        loop
        autoPlay
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  if (media.type === 'audio') {
    return (
      <div className="absolute inset-0 flex items-end bg-slate-900 p-5 sm:p-8">
        {gift.image && <img src={gift.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <audio src={media.url} controls className="relative z-10 w-full" />
      </div>
    );
  }
  return (
    <img
      src={media.url}
      alt={gift.title}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
};

export default function GiftHeroSlider({ categories = [], navigateTo, addToCart, onOpenGift }) {
  const progressCircle = useRef(null);
  const progressContent = useRef(null);
  const containerRef = useRef(null);
  const swiperRef = useRef(null);
  const appendedSlideCount = useRef(0);
  const [gifts, setGifts] = useState([]);
  const [giftLoadError, setGiftLoadError] = useState('');
  const [sliderGifts, setSliderGifts] = useState(gifts);
  const [isLargeScreen, setIsLargeScreen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
  );

  useEffect(() => {
    let isCurrent = true;
    loadGiftOffers()
      .then((loadedGifts) => {
        if (isCurrent) setGifts(loadedGifts);
      })
      .catch((error) => {
        if (!isCurrent) return;
        setGiftLoadError(error.response?.data?.message || 'Gift offers could not be loaded.');
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    setSliderGifts(gifts);
    appendedSlideCount.current = 0;
  }, [gifts]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const updateScreenSize = (event) => setIsLargeScreen(event.matches);
    mediaQuery.addEventListener('change', updateScreenSize);
    return () => mediaQuery.removeEventListener('change', updateScreenSize);
  }, []);

  useEffect(() => {
    if (!gifts.length || !sliderGifts.length || typeof window === 'undefined') return;

    const containerWidth = containerRef.current?.clientWidth || window.innerWidth;
    const neededSlides = Math.max(gifts.length, Math.ceil(containerWidth / 378) + 3);

    if (sliderGifts.length < neededSlides) {
      const extraSlides = Array.from({ length: neededSlides - sliderGifts.length }, () => {
        const slideNumber = appendedSlideCount.current;
        appendedSlideCount.current += 1;
        return { ...gifts[slideNumber % gifts.length], _sliderKey: `appended-${slideNumber}` };
      });
      setSliderGifts((current) => [...current, ...extraSlides]);
    }
  }, [gifts, sliderGifts.length, isLargeScreen]);

  useEffect(() => {
    swiperRef.current?.update();
  }, [sliderGifts.length]);

  const onAutoplayTimeLeft = (_, time, progress) => {
    progressCircle.current?.style.setProperty('--progress', 1 - progress);
    if (progressContent.current) {
      progressContent.current.textContent = `${Math.ceil(time / 1000)}s`;
    }
  };

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {gifts.length > 0 ? (
            <div ref={containerRef} className="relative overflow-hidden rounded-3xl lg:px-8 xl:px-12">
              <Swiper
        key={`gift-hero-swiper-${isLargeScreen ? 'coverflow' : 'fade'}`}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        className="gift-hero-swiper"
        modules={[Autoplay, Navigation, Pagination, EffectCoverflow, EffectFade]}
        effect="coverflow"
        grabCursor
        slidesPerView="auto"
        initialSlide={lastActiveSlide}
        centeredSlides
        spaceBetween={-18}
        loop
        loopAdditionalSlides={0}
        loopAddBlankSlides={false}
        watchOverflow
        observer
        observeParents
        observeSlideChildren
        speed={700}
        navigation
        pagination={{ clickable: true }}
        autoplay={{ delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: false }}
        fadeEffect={{ crossFade: true }}
        coverflowEffect={{ rotate: 50, stretch: 0, depth: 100, modifier: 1, slideShadows: false }}
        onAutoplayTimeLeft={onAutoplayTimeLeft}
        onSlideChange={(swiper) => {
          lastActiveSlide = swiper.realIndex % gifts.length;
          if (swiper.activeIndex >= sliderGifts.length - 1) {
            const extraSlides = Array.from({ length: 2 }, () => {
              const slideNumber = appendedSlideCount.current;
              appendedSlideCount.current += 1;
              return { ...gifts[slideNumber % gifts.length], _sliderKey: `appended-${slideNumber}` };
            });
            setSliderGifts((current) => [...current, ...extraSlides]);
          }
        }}
              >
                {sliderGifts.map((gift, index) => {
          const media = getGiftMedia(gift);
          return (
            <SwiperSlide
              key={gift._sliderKey || `${gift._id}-${index}`}
              className="gift-coverflow-slide bg-white !h-[580px] !w-[460px] rounded-3xl p-0"
            >
              <article
                className="relative isolate h-full w-full max-h-full max-w-full cursor-pointer overflow-hidden rounded-3xl bg-slate-950"
                onClick={() => onOpenGift?.(gift)}
              >
                <div className="absolute inset-0 h-full w-full overflow-hidden rounded-3xl">
                  <GiftMedia gift={gift} />
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenGift?.(gift);
                  }}
                  className="absolute right-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-slate-950/70 text-orange-300 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-slate-950 hover:text-orange-200"
                  title="সকল গিফট অফার দেখুন"
                  aria-label="সকল গিফট অফার দেখুন"
                >
                  <Gift size={21} />
                </button>
                <button
                  type="button"
                  disabled={gift.stock < 1}
                  onClick={(event) => {
                    event.stopPropagation();
                    addToCart?.({
                      ...gift,
                      name: gift.title,
                      images: [media?.url || gift.image].filter(Boolean),
                      gallery: gift.gallery || (media ? [media] : []),
                      itemType: 'gift',
                      gift: gift._id,
                    }, 1);
                  }}
                  className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-500"
                >
                  {gift.stock < 1 ? 'Out of stock' : 'Order Now'}
                </button>
              </article>
            </SwiperSlide>
          );
                })}

                <div slot="container-end" className="absolute bottom-5 right-5 z-20">
                  <div className="relative h-11 w-11">
                    <svg ref={progressCircle} viewBox="0 0 48 48" className="h-11 w-11 -rotate-90 text-orange-300">
                      <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="[stroke-dasharray:126] [stroke-dashoffset:calc(126px*var(--progress))]" />
                    </svg>
                    <span ref={progressContent} className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white" />
                  </div>
                </div>
              </Swiper>
            </div>
          ) : giftLoadError ? (
            <div role="alert" className="flex min-h-[230px] items-center justify-center rounded-3xl bg-slate-100 p-6 text-center text-sm text-red-600 lg:min-h-[400px]">
              {giftLoadError}
            </div>
          ) : null}
        </div>

        <aside
          className="relative min-h-[230px] overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl lg:min-h-[400px]"
          style={{
            backgroundImage: 'radial-gradient(circle at 82% 76%, rgba(251, 146, 60, 0.35), transparent 38%), linear-gradient(145deg, #f97316, #0f172a 78%)',
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-10 h-56 w-56 rounded-full border border-white/20 bg-gradient-to-br from-amber-300/25 to-orange-950/20 blur-sm" />
          <p className="relative z-10 text-xs font-bold uppercase tracking-[0.2em] text-orange-100">Featured offer</p>
          <h2 className="relative z-10 mt-4 text-3xl font-black leading-tight">Special deals<br />for you</h2>
          <p className="relative z-10 mt-3 max-w-[190px] text-sm leading-6 text-orange-50">Find selected products at great prices today.</p>
          <button
            type="button"
            onClick={() => onOpenGift?.(gifts[0])}
            className="relative z-10 mt-6 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-orange-50"
          >
            View offer
          </button>
        </aside>
      </div>

      <div className="mt-10">
        <SwiperSectionWithArrows
          title="Popular Categories"
          onTitleClick={() => navigateTo?.('all-categories')}
          autoplay={categories.length > 1}
          loop={categories.length > 1}
        >
          {categories.map((category) => {
            const categoryId = category.id || category._id;
            return (
              <SwiperSlide key={categoryId} style={{ width: '128px' }}>
                <CategoryImageCard category={category} onSelect={() => navigateTo(`main-${categoryId}`)} />
              </SwiperSlide>
            );
          })}
        </SwiperSectionWithArrows>
      </div>
    </>
  );
}
