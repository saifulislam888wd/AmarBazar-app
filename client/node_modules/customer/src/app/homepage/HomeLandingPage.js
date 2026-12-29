import { useState } from 'react';
import ProductCard from '../../components/(storefront)/ProductCard/ProductCard';
import WishlistSection from '../../components/(storefront)/AllProductsSee/WishlistSection';
import PopularProductsSection from '../../components/(storefront)/AllProductsSee/PopularProductsSection';
import AllProductsSection from '../../components/(storefront)/AllProductsSee/AllProductsSection';
import CategoryProductsSection, { CategoryImageCard } from '../../components/(storefront)/categories/CategoryProductsSection';
import GiftHeroSlider from '../../components/(storefront)/GiftHeroSlider/GiftHeroSlider';
import CampaignBannerModal from '../../components/(storefront)/CampaignBanner/CampaignBanner';
import useHomeProducts from '../Customer/useHomeProducts';
import HomeProductSections from './HomeProductSections';

const flattenCategories = (categories) => categories.flatMap((category) => [
  category,
  ...flattenCategories(category.children || []),
]);

const NestedCategoryGroup = ({ category, navigateTo, depth = 0 }) => {
  const categoryId = category.id || category._id;
  const children = category.children || [];
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className={`rounded-2xl border p-3 shadow-sm transition-colors sm:p-4 ${depth === 0 ? 'border-orange-100 bg-white' : 'border-slate-200 bg-slate-50'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-h-40 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-950 to-slate-800 p-3">
          <CategoryImageCard
            category={category}
            onSelect={() => navigateTo(`main-${categoryId}`)}
          />
        </div>

        <div className="min-w-0 flex-1 px-1 py-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${depth === 0 ? 'bg-orange-100 text-orange-700' : 'bg-white text-slate-500'}`}>
            {depth === 0 ? 'Main category' : 'Subcategory'}
          </span>
          {children.length > 0 ? (
            <>
              <p className="mt-3 text-sm text-slate-500">
                {children.length} {children.length === 1 ? 'subcategory' : 'subcategories'} inside
              </p>
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded((expanded) => !expanded)}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                {isExpanded ? 'Hide subcategories' : 'Show subcategories'}
                <span aria-hidden="true" className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}>⌄</span>
              </button>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No subcategories</p>
          )}
        </div>
      </div>

      {children.length > 0 && isExpanded && (
        <div className="ml-3 mt-4 space-y-3 border-l-2 border-orange-200 pl-3 sm:ml-5 sm:pl-5">
          {children.map((child) => (
            <NestedCategoryGroup
              key={child.id || child._id}
              category={child}
              navigateTo={navigateTo}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default function HomeLandingPage({
  activeTab,
  navigateTo,
  currentCategory,
  displayedProducts = [],
  isLoading = false,
  nestedCategories = [],
  addToCart,
  decreaseQuantity,
  removeFromCart,
  cartItems = [],
  setAppliedCoupon,
  setIsCartOpen,
  wishlistItems = [],
  toggleWishlist,
  onOpenDetails,
  onOpenGift,
}) {
  const [categoryView, setCategoryView] = useState('category');
  const { orderedProducts, popularProducts } = useHomeProducts(displayedProducts);
  const isHome = activeTab === 'home';
  const productCardProps = {
    cartItems,
    addToCart,
    decreaseQuantity,
    removeFromCart,
    setAppliedCoupon,
    setIsCartOpen,
    wishlistItems,
    toggleWishlist,
    onOpenDetails,
  };

  return (
    <div className="space-y-8">
      {isHome && (
        <>
          <CampaignBannerModal navigateTo={navigateTo} />
          <GiftHeroSlider
            categories={nestedCategories}
            navigateTo={navigateTo}
            addToCart={addToCart}
            onOpenGift={onOpenGift}
          />
          <HomeProductSections
            categories={nestedCategories}
            popularProducts={popularProducts}
            orderedProducts={orderedProducts}
            productCardProps={productCardProps}
            navigateTo={navigateTo}
            isLoading={isLoading}
          />
        </>
      )}

      {activeTab === 'wishlist' && (
        <WishlistSection
          wishlistItems={wishlistItems}
          renderProductCard={(item) => (
            <ProductCard key={item._id || item.id} prod={item} {...productCardProps} />
          )}
        />
      )}

      {activeTab === 'popular-products' && (
        <PopularProductsSection
          products={popularProducts}
          isLoading={isLoading}
          productCardProps={productCardProps}
        />
      )}

      {activeTab === 'all-products' && (
        <AllProductsSection
          products={orderedProducts}
          popularProducts={popularProducts}
          wishlistItems={wishlistItems}
          isLoading={isLoading}
          productCardProps={productCardProps}
          onOpenGift={onOpenGift}
        />
      )}

      {activeTab === 'all-categories' && (
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-800">All Categories</h1>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Category view">
              {[
                { id: 'category', label: 'Category' },
                { id: 'inside', label: 'Category inside' },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={categoryView === option.id}
                  onClick={() => setCategoryView(option.id)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${categoryView === option.id ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-orange-50 hover:text-orange-700'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {nestedCategories.length ? (
            categoryView === 'category' ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {flattenCategories(nestedCategories).map((category) => {
                  const categoryId = category.id || category._id;
                  return (
                    <div key={categoryId} className="flex min-h-44 items-center justify-center rounded-2xl bg-slate-900 p-3">
                      <CategoryImageCard
                        category={category}
                        onSelect={() => navigateTo(`main-${categoryId}`)}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {nestedCategories.map((category) => (
                  <NestedCategoryGroup
                    key={category.id || category._id}
                    category={category}
                    navigateTo={navigateTo}
                  />
                ))}
              </div>
            )
          ) : (
            <p className="py-12 text-center text-slate-500">No categories are available right now.</p>
          )}
        </section>
      )}

      {!['home', 'wishlist', 'popular-products', 'all-products', 'all-categories'].includes(activeTab) && (
        <CategoryProductsSection
          category={currentCategory}
          products={orderedProducts}
          isLoading={isLoading}
          navigateTo={navigateTo}
          productCardProps={productCardProps}
        />
      )}
    </div>
  );
}
