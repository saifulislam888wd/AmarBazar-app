import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronsDown, ChevronsUp, Filter, RotateCcw, Tags } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Mousewheel } from 'swiper/modules';
import { buildCategoryTree, nestedCategories } from '../../data/categories';
import CategoryItem from '../../components/(storefront)/categories/CategoryItem';
import 'swiper/css';
import 'swiper/css/free-mode';

const emptyOpenStates = () => ({ 1: {}, 2: {}, 3: {} });

export default function Sidebar({
  activeTab,
  setActiveTab,
  isPinned,
  setIsPinned,
  setHeaderAction,
  categories = [],
  productFilters = {},
  setProductFilters,
  brands = [],
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [sidebarView, setSidebarView] = useState('categories');
  const [openStates, setOpenStates] = useState(emptyOpenStates);
  const swiperRef = useRef(null);
  const isExpanded = isPinned || isHovered;

  const categoryTree = useMemo(() => {
    if (categories.length) return buildCategoryTree(categories);
    return nestedCategories || [];
  }, [categories]);

  const toggleState = (level, id, forceValue = null) => {
    setOpenStates((current) => ({
      ...current,
      [level]: { ...current[level], [id]: forceValue ?? !current[level]?.[id] },
    }));
  };
  const updateFilter = (name, value) => {
    setProductFilters?.((current) => ({ ...current, [name]: value }));
  };
  const resetFilters = () => {
    setProductFilters?.({ minPrice: '', maxPrice: '', brand: '', minRating: '', inStockOnly: false });
  };
  const expandableCategories = useMemo(() => categoryTree.filter((category) => category.children?.length), [categoryTree]);
  const areAllCategoriesOpen = expandableCategories.length > 0 &&
    expandableCategories.every((category) => openStates[1]?.[category.id || category._id]);

  useEffect(() => {
    if (!setHeaderAction) return undefined;
    if (sidebarView !== 'categories' || expandableCategories.length === 0) {
      setHeaderAction(null);
      return undefined;
    }

    setHeaderAction(
      <button
        type="button"
        onClick={() => {
          const nextOpen = !areAllCategoriesOpen;
          setOpenStates((current) => ({
            ...current,
            1: Object.fromEntries(expandableCategories.map((item) => [item.id || item._id, nextOpen])),
          }));
        }}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        aria-label={areAllCategoriesOpen ? 'Collapse all categories' : 'Expand all categories'}
        title={areAllCategoriesOpen ? 'Collapse all categories' : 'Expand all categories'}
      >
        {areAllCategoriesOpen ? <ChevronsUp size={15} /> : <ChevronsDown size={15} />}
      </button>,
    );

    return () => setHeaderAction(null);
  }, [areAllCategoriesOpen, expandableCategories, setHeaderAction, sidebarView]);

  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper) return;

    const updateSwiper = () => {
      swiper.update();
      swiper.updateSlides();
      swiper.updateSize();
    };

    const frame = requestAnimationFrame(updateSwiper);
    const timer = setTimeout(updateSwiper, 250);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [openStates, categoryTree, sidebarView, isExpanded]);

  const renderCategoryItem = (category) => (
    <CategoryItem
      key={category.id || category._id}
      item={category}
      level={1}
      isExpanded={isExpanded}
      setIsPinned={setIsPinned}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      openStates={openStates}
      toggleState={toggleState}
      isTabActive={(prefix, id) => activeTab === `${prefix}-${id}` || activeTab.endsWith(`-${id}`)}
    />
  );

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex h-full flex-col text-gray-300 select-none"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-700">
        <div className="px-1">
          {isExpanded && (
            <nav className="space-y-1 border-t border-slate-700/50 px-2 pb-2 pt-1.5" aria-label="Customer menu">
              {[
                { id: 'track-order', label: 'অর্ডার ট্র্যাকিং' },
                { id: 'wishlist', label: 'পছন্দের তালিকা' },
                { id: 'offers', label: 'গিফট অফার' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                    activeTab === item.id ? 'bg-orange-500/20 text-white' : 'text-slate-200 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full border border-slate-500 bg-slate-700" aria-hidden="true" />
                  {item.label}
                </button>
              ))}
            </nav>
          )}
        </div>

        <section className="mt-2 flex min-h-0 flex-1 flex-col border-t border-slate-800/60 px-1 pt-2 pb-6">
          {isExpanded && (
            <div className="mb-2 flex items-center justify-between px-3">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                {sidebarView === 'filters' ? 'Filters' : 'Categories'}
              </p>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setSidebarView(sidebarView === 'filters' ? 'categories' : 'filters')}
                  className="rounded-lg bg-slate-800 p-1.5 text-slate-200"
                  aria-label={sidebarView === 'filters' ? 'Show categories' : 'Show filters'}
                >
                  {sidebarView === 'filters' ? <Tags size={15} /> : <Filter size={15} />}
                </button>
              </div>
            </div>
          )}
          {sidebarView === 'filters' ? (
            isExpanded && (
              <div className="space-y-3 px-3 pb-3 text-xs">
                <label className="block">Minimum price<input type="number" min="0" value={productFilters.minPrice || ''} onChange={(event) => updateFilter('minPrice', event.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-white" /></label>
                <label className="block">Maximum price<input type="number" min="0" value={productFilters.maxPrice || ''} onChange={(event) => updateFilter('maxPrice', event.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-white" /></label>
                <label className="block">Brand<select value={productFilters.brand || ''} onChange={(event) => updateFilter('brand', event.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-white"><option value="">All brands</option>{brands.map((brand) => <option key={brand._id || brand.slug || brand.name} value={brand.name}>{brand.name}</option>)}</select></label>
                <label className="block">Minimum rating<select value={productFilters.minRating || ''} onChange={(event) => updateFilter('minRating', event.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-white"><option value="">All ratings</option><option value="4">4 stars and up</option><option value="3">3 stars and up</option><option value="2">2 stars and up</option></select></label>
                <label className="flex items-center justify-between rounded bg-slate-800 p-2">In stock only<input type="checkbox" checked={Boolean(productFilters.inStockOnly)} onChange={(event) => updateFilter('inStockOnly', event.target.checked)} /></label>
                <button type="button" onClick={resetFilters} className="flex w-full items-center justify-center gap-1 rounded border border-slate-700 py-2 text-slate-300 hover:text-orange-400"><RotateCcw size={13} />Reset filters</button>
              </div>
            )
          ) : (
            categoryTree.length > 8 ? (
              <Swiper
                onSwiper={(instance) => {
                  swiperRef.current = instance;
                }}
                direction="vertical"
                modules={[FreeMode, Mousewheel]}
                freeMode={{ enabled: true, sticky: false, momentumRatio: 0.6 }}
                mousewheel={{ forceToAxis: true, releaseOnEdges: true }}
                slidesPerView="auto"
                spaceBetween={2}
                observer
                observeParents
                resizeObserver
                className="w-full px-1 [&_.swiper-wrapper]:pb-12"
              >
                {categoryTree.map((category) => (
                  <SwiperSlide key={category.id || category._id} className="!h-auto">
                    {renderCategoryItem(category)}
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              <div className="pb-12">
                {categoryTree.map(renderCategoryItem)}
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}