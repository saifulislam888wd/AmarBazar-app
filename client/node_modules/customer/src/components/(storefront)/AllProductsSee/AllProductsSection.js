import ProductCard from '../ProductCard/ProductCard';

export default function AllProductsSection({ products = [], isLoading, productCardProps }) {
  return (
    <section>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-slate-800">All Products</h2>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          {products.length} Products
        </span>
      </div>
      {isLoading ? (
        <div className="py-12 text-center text-slate-400">Loading products...</div>
      ) : products.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-5">
          {products.map((product) => (
            <ProductCard key={product._id || product.id} prod={product} {...productCardProps} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-400">No products are available right now.</div>
      )}
    </section>
  );
}
