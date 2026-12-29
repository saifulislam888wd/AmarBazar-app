
import { memo, useState } from 'react';
import { SwiperSlide } from 'swiper/react';

import ProductCard from '../ProductCard/ProductCard';
import SwiperSectionWithArrows from '../../../app/Customer/SwiperSectionWithArrows';
import categoryDefaultImage from '../../../../../shared/assets/Logos/Categories-logo.png';

// Utilities
const getId = item => item?.id ?? item?._id;

const getTab = (parent, sub) =>
  sub?.children?.length
    ? `sub-${getId(parent)}-${getId(sub)}`
    : `prod-${getId(sub)}`;

const STATUS_CLASS = 'py-12 text-center text-slate-400';

const GRID_CLASS =
  'grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-5';

// Shared Status
const StatusMessage = ({ children }) => (
  <div className={STATUS_CLASS}>{children}</div>
);

// Category Image Card
export const CategoryImageCard = memo(({ category, onSelect }) => {
  const { name, backgroundImage } = category;
  const [loadedBackground, setLoadedBackground] = useState('');
  const isBackgroundLoaded = Boolean(backgroundImage) && loadedBackground === backgroundImage;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Open ${name}`}
      className="group mx-auto flex w-32 flex-col items-center rounded-xl text-center"
    >
      <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl">
        <img
          src={categoryDefaultImage}
          alt={backgroundImage ? '' : name}
          aria-hidden={Boolean(backgroundImage)}
          loading="lazy"
          draggable={false}
          className={`absolute inset-0 h-full w-full -translate-y-1 object-contain object-bottom transition-opacity duration-300 ${isBackgroundLoaded ? 'opacity-0' : 'opacity-50'}`}
        />

        {backgroundImage && (
          <>
            <img
              src={backgroundImage}
              alt={name}
              loading="lazy"
              draggable={false}
              onLoad={() => setLoadedBackground(backgroundImage)}
              className={`absolute inset-0 h-full w-full -translate-y-1 object-contain object-bottom transition-opacity duration-300 ${isBackgroundLoaded ? 'opacity-100' : 'opacity-0'}`}
            />

            {isBackgroundLoaded && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/20 via-slate-950/10 to-transparent"
              />
            )}
          </>
        )}
      </div>

      <span className="w-full truncate p-1 text-sm text-white transition-colors group-hover:text-orange-100 sm:text-base">
        {name}
      </span>
    </button>
  );
});

CategoryImageCard.displayName = 'CategoryImageCard';

// Reusable Product Grid
const ProductGrid = memo(({ products, productCardProps }) => (
  <div className={GRID_CLASS}>
    {products.map(prod => (
      <ProductCard
        key={getId(prod)}
        prod={prod}
        {...productCardProps}
      />
    ))}
  </div>
));

ProductGrid.displayName = 'ProductGrid';

// Main Component
export default function CategoryProductsSection({
  category,
  products = [],
  isLoading,
  navigateTo,
  productCardProps,
}) {
  const subs = category?.children ?? [];
  const title = category?.name || 'Category';

  return (
    <section>
      {/* Subcategories */}
      {subs.length > 0 && (
        <div className="py-2">
          <SwiperSectionWithArrows>
            {subs.map(sub => (
              <SwiperSlide key={getId(sub)} style={{ width: 128 }}>
                <CategoryImageCard
                  category={sub}
                  onSelect={() => navigateTo?.(getTab(category, sub))}
                />
              </SwiperSlide>
            ))}
          </SwiperSectionWithArrows>
        </div>
      )}

      {/* Products */}
      <div className="mt-6">
        <h2 className="mb-6 flex flex-wrap items-center justify-between gap-3 text-2xl font-bold text-slate-800">
          Products in {title} ({products.length})
        </h2>

        {isLoading ? (
          <StatusMessage>Loading products...</StatusMessage>
        ) : products.length > 0 ? (
          <ProductGrid
            products={products}
            productCardProps={productCardProps}
          />
        ) : (
          <StatusMessage>
            No products are available in this category right now.
          </StatusMessage>
        )}
      </div>
    </section>
  );
}
