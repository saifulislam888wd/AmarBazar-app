import ProductCard from '../../components/(storefront)/ProductCard/ProductCard';
import WishlistSection from '../../components/(storefront)/AllProductsSee/WishlistSection';
import PopularProductsSection from '../../components/(storefront)/AllProductsSee/PopularProductsSection';
import AllProductsSection from '../../components/(storefront)/AllProductsSee/AllProductsSection';
import CategoryProductsSection from '../../components/(storefront)/categories/CategoryProductsSection';
import GiftHeroSlider from '../../components/(storefront)/GiftHeroSlider/GiftHeroSlider';
import CampaignBannerModal from '../../components/(storefront)/CampaignBanner/CampaignBanner';
import useHomeProducts from '../Customer/useHomeProducts';
import HomeProductSections from './HomeProductSections';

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

      {!['home', 'wishlist', 'popular-products', 'all-products'].includes(activeTab) && (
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
