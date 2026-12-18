import { Eye, LoaderCircle, Pencil, Trash2 } from 'lucide-react';

const formatPrice = (amount) => Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 });
const getVariantLabel = (variant) => [variant.color, variant.size || variant.systemOption].filter(Boolean).join(' / ');

export default function ProductManagementCard({
  product,
  reviewCount,
  orderCount,
  isBlinking,
  isHidden,
  isToggling,
  onOpenView,
  onReviewClick,
  onToggleVisibility,
  onEdit,
  onDelete,
}) {
  const weightBased = Boolean(product.attributes?.weightBased);
  const stock = Number(product.stock || 0);
  const displayStock = weightBased ? `${(stock / 1000).toLocaleString('en-BD', { maximumFractionDigits: 3 })} kg` : stock;
  const variants = product.colorVariants || [];
  const image = product.images?.[0] || variants[0]?.images?.[0];

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative aspect-[4/3] bg-slate-100">
        {image ? (
          <img src={image} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">No product image</div>
        )}
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${isHidden ? 'bg-slate-800/80 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
          {isHidden ? 'Hidden' : 'Active'}
        </span>
      </div>

      <div className="space-y-3 p-4">
        <div>
          <h2 className="truncate font-bold text-slate-900">{product.name}</h2>
          <p className="mt-1 truncate text-xs text-slate-500">{product.brand || 'No brand'} · {product.sku || 'No SKU'}</p>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bold text-orange-700">৳{formatPrice(product.price)}{weightBased ? ' / kg' : ''}</p>
          <p className="text-xs text-slate-500">{displayStock} in stock</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">{variants.length} variants</span>
          <span className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700">{orderCount} orders</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">{product.assignedEmployee?.name || 'Unassigned'}</span>
        </div>

        {variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {variants.slice(0, 3).map((variant, index) => (
              <span key={variant.id || variant._id || index} className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600">
                {getVariantLabel(variant) || 'Variant'} · ৳{formatPrice(variant.price ?? product.price)}
              </span>
            ))}
            {variants.length > 3 && <span className="px-1 py-1 text-xs text-slate-500">+{variants.length - 3} more</span>}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={!reviewCount && !isBlinking}
            onClick={onReviewClick}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${isBlinking ? 'comment-count-blinking text-white' : 'bg-orange-50 text-orange-700 disabled:bg-slate-100 disabled:text-slate-400'}`}
            title={reviewCount ? 'Open the latest customer comment' : 'No customer comments'}
          >
            {reviewCount} comments
          </button>

          <div className="flex items-center gap-1.5">
            <label className="relative inline-flex cursor-pointer items-center" title={isHidden ? 'Show to customers' : 'Hide from customers'}>
              <input
                type="checkbox"
                checked={!isHidden}
                disabled={isToggling}
                onChange={onToggleVisibility}
                aria-label={`${isHidden ? 'Show' : 'Hide'} ${product.name} from customers`}
                className="peer sr-only"
              />
              <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600" />
              <span className="absolute left-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4">
                {isToggling && <LoaderCircle size={11} className="animate-spin text-indigo-600" />}
              </span>
            </label>
            <button type="button" onClick={onOpenView} aria-label={`View ${product.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50">
              <Eye size={15} />
            </button>
            <button type="button" onClick={onEdit} aria-label={`Edit ${product.name}`} className="rounded-lg border border-orange-200 p-2 text-orange-700 hover:bg-orange-50">
              <Pencil size={15} />
            </button>
            <button type="button" onClick={onDelete} aria-label={`Delete ${product.name}`} className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
