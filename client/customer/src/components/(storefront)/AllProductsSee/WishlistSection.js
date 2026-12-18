export default function WishlistSection({ wishlistItems = [], renderProductCard }) {
  return (
    <section className="rounded-2xl border border-white/80 bg-slate-100/70 p-6 shadow-[0_0_15px_rgba(255,255,255,0.6)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Your Wishlist</h2>
        <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white">
          {wishlistItems.length} Items
        </span>
      </div>

      {wishlistItems.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-5">
          {wishlistItems.map((item) => renderProductCard(item))}
        </div>
      ) : (
        <p className="text-slate-500">No products have been added to your wishlist yet.</p>
      )}
    </section>
  );
}
