import { FaFire } from 'react-icons/fa';
import ProductCard from '../ProductCard/ProductCard';

export default function PopularProductsSection({ products = [], isLoading, productCardProps }) {
  return (
    <section>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
          <span className="text-orange-500"><FaFire /></span> Popular Products
        </h2>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          {products.length} Products
        </span>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-slate-400">Loading popular products...</div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-5">
          {products.map((prod) => (
            <ProductCard key={prod._id || prod.id} prod={prod} {...productCardProps} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-400">No popular products are available right now.</div>
      )}
    </section>
  );
}
