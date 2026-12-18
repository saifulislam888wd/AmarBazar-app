import { CheckCircle2, X } from 'lucide-react';

const formatPrice = (amount) => Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 });
const getVariantLabel = (variant) => [variant.color, variant.size || variant.systemOption].filter(Boolean).join(' / ');

export default function SavedProductPreview({ product, onContinue, onClose }) {
  const weightBased = Boolean(product.attributes?.weightBased);
  const stock = Number(product.stock || 0);
  const displayStock = weightBased ? `${(stock / 1000).toLocaleString('en-BD', { maximumFractionDigits: 3 })} kg` : stock;
  const variants = product.colorVariants || [];
  const image = product.images?.[0] || variants[0]?.images?.[0];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="saved-product-preview-title" className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="text-emerald-600" size={20} />
            <div>
              <h2 id="saved-product-preview-title" className="font-bold text-slate-900">Product saved</h2>
              <p className="text-xs text-slate-500">Preview the saved product card</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close preview" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>

        <div className="grid gap-5 p-5 sm:grid-cols-[220px_1fr]">
          <div className="aspect-square overflow-hidden rounded-xl bg-slate-100">
            {image ? (
              <img src={image} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">No product image</div>
            )}
          </div>
          <div className="space-y-3">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${product.is_active === false ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
              {product.is_active === false ? 'Hidden from customers' : 'Visible to customers'}
            </span>
            <div>
              <h3 className="text-xl font-bold text-slate-900">{product.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{product.brand || 'AmarBazar'} · SKU: {product.sku || '—'}</p>
            </div>
            <p className="text-lg font-bold text-orange-700">৳{formatPrice(product.price)}{weightBased ? ' / kg' : ''}</p>
            <p className="text-sm text-slate-600">Stock: {displayStock}</p>
            {variants.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">Variants</p>
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((variant, index) => (
                    <span key={variant.id || variant._id || index} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700">
                      {getVariantLabel(variant) || 'Variant'} · ৳{formatPrice(variant.price ?? product.price)} · {weightBased ? `${(Number(variant.stock || 0) / 1000).toLocaleString('en-BD', { maximumFractionDigits: 3 })} kg` : `${Number(variant.stock || 0)} in stock`}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="flex justify-end border-t border-slate-100 px-5 py-4">
          <button type="button" onClick={onContinue} className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">
            Continue to product cards
          </button>
        </footer>
      </section>
    </div>
  );
}
