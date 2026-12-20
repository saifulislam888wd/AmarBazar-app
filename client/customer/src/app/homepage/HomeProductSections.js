import { useMemo, useState } from 'react';
import { SwiperSlide } from 'swiper/react';
import { FaCog, FaFire } from 'react-icons/fa';
import ProductCard from '../../components/(storefront)/ProductCard/ProductCard';
import SwiperSectionWithArrows from '../Customer/SwiperSectionWithArrows';

const getAllCategoryIds = (category) => {
  const ids = [String(category.id || category._id)];
  category.children?.forEach((child) => ids.push(...getAllCategoryIds(child)));
  return ids;
};

export default function HomeProductSections({
  categories = [],
  popularProducts = [],
  orderedProducts = [],
  productCardProps,
  navigateTo,
  isLoading = false,
}) {
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [sortMode, setSortMode] = useState('random');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const categoryOptions = useMemo(() => {
    const flatten = (items, parents = []) => items.flatMap((category) => {
      const id = String(category.id || category._id || '');
      const descendants = flatten(category.children || [], [...parents, id]);
      return [{ ...category, id, categoryIds: [id, ...descendants.flatMap((item) => item.categoryIds)] }, ...descendants];
    });
    return flatten(categories);
  }, [categories]);
  const isGroupedByCategory = selectedCategoryId === 'category-wise';
  const selectedCategory = categoryOptions.find((category) => category.id === selectedCategoryId);
  const sortedProducts = useMemo(() => {
    if (sortMode === 'name') {
      return [...orderedProducts].sort((first, second) => String(first.name || '').trim().localeCompare(String(second.name || '').trim(), undefined, { numeric: true, sensitivity: 'base' }));
    }
    return orderedProducts;
  }, [orderedProducts, sortMode]);
  const browsedProducts = selectedCategory
    ? sortedProducts.filter((product) => {
      const productCategoryId = String(product.category_id || product.categoryId || product.category?._id || product.category?.id || product.category || '');
      return selectedCategory.categoryIds.includes(productCategoryId);
    })
    : sortedProducts;

  return (
    <div className="mt-8 space-y-10">
      {selectedCategoryId === 'all' && (
        <div className="hidden">
          <button
            type="button"
            onClick={() => navigateTo('all-products')}
            className="rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-orange-600"
          >
            All Products →
          </button>
        </div>
      )}
      {popularProducts.length > 0 && (
        <section className="rounded-xl border border-white/0 bg-slate-100/0 p-2 shadow-[0_0_15px_rgba(255,255,255,0.6)] backdrop-blur-[2px]">
          <article className="relative">
            <SwiperSectionWithArrows
                title="Popular Products"
                icon={<FaFire />}
                action={(
                  <button
                    type="button"
                    onClick={() => navigateTo('popular-products')}
                    className="text-xs font-bold text-orange-600 transition hover:underline sm:text-sm"
                  >
                    See All →
                  </button>
                )}
              >
              {popularProducts.map((product) => (
                <SwiperSlide className="pb-2" key={product._id || product.id} style={{ width: '200px' }}>
                  <ProductCard prod={product} {...productCardProps} />
                </SwiperSlide>
              ))}
            </SwiperSectionWithArrows>
          </article><br />

          <article className="relative ">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 pl-3 pr-12 pt-1">
                <h2 className="text-xl font-extrabold text-slate-800 sm:text-2xl">Browse Products</h2>
                {selectedCategoryId === 'all' && (
                  <div className="mt-2 flex w-full items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500">Browse all products or by category</span>

                  <button
                  type="button"
                  onClick={() => navigateTo('all-products')}
                  className="text-xs font-bold text-orange-600 transition hover:underline sm:text-sm"
                  >
                    All Products →
                  </button>
                  </div>
                )}
                
              </div>
              <div className="absolute right-0 top-0">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((open) => !open)}
                  className="flex h-9 w-9 items-center justify-center rounded-full   text-slate-600 transition  hover:text-orange-600"
                  aria-label="Product view settings"
                  aria-expanded={settingsOpen}
                >
                  <FaCog size={15} />
                </button>
                {settingsOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div>
                      <p className="mb-2 text-xs font-bold text-slate-700">View products</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedCategoryId('all')}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${selectedCategoryId === 'all' ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:border-orange-300'}`}
                        >
                          All Products
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedCategoryId('category-wise')}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${selectedCategoryId === 'category-wise' ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:border-orange-300'}`}
                        >
                          By Category
                        </button>
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="mb-2 text-xs font-bold text-slate-700">Sort by</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSortMode('random')}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${sortMode === 'random' ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:border-orange-300'}`}
                        >
                          Random
                        </button>
                        <button
                          type="button"
                          onClick={() => setSortMode('name')}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${sortMode === 'name' ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:border-orange-300'}`}
                        >
                          Name (A–Z)
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="mt-3 w-full rounded-lg bg-orange-500 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            </div>
            {isLoading ? (
              <div className="py-10 text-center text-sm text-slate-400">Loading products...</div>
            ) : isGroupedByCategory ? (
              <div className="space-y-8">
                {categories.map((category) => {
                  const categoryIds = getAllCategoryIds(category);
                  const categoryProducts = sortedProducts.filter((product) => {
                    const productCategoryId = String(product.category_id || product.categoryId || product.category?._id || product.category?.id || product.category || '');
                    return categoryIds.includes(productCategoryId);
                  });
                  if (!categoryProducts.length) return null;
                  return (
                    <section key={category.id || category._id} className="border-t border-slate-200/80 pt-5 first:border-0 first:pt-0">
                      <SwiperSectionWithArrows
                        title={category.name}
                        icon={<span>{category.icon || '📁'}</span>}
                        action={(
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold text-slate-500">{categoryProducts.length} Products</span>
                            <button
                              type="button"
                              onClick={() => navigateTo(`main-${category.id || category._id}`)}
                              className="text-xs font-bold text-orange-600 transition hover:underline sm:text-sm"
                            >
                              See All →
                            </button>
                          </div>
                        )}
                      >
                        {categoryProducts.map((product) => (
                          <SwiperSlide className="pb-2" key={product._id || product.id} style={{ width: '200px' }}>
                            <ProductCard prod={product} {...productCardProps} />
                          </SwiperSlide>
                        ))}
                      </SwiperSectionWithArrows>
                    </section>
                  );
                })}
              </div>
            ) : browsedProducts.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-5">
                {browsedProducts.map((product) => <ProductCard key={product._id || product.id} prod={product} {...productCardProps} />)}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-400">এই ক্যাটাগরিতে কোনো পণ্য নেই।</div>
            )}
          </article>
        </section>
        
      )}


    </div>
  );
}
