import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const getVariantStock = (variant, weightBased) => {
  const stock = Number(variant?.stock);
  if (!Number.isFinite(stock)) return 0;
  return Math.max(0, weightBased ? stock / 1000 : Math.floor(stock));
};

const formatQuantity = (quantity) => Number(quantity || 0).toLocaleString('en-BD', {
  maximumFractionDigits: 3,
});

export default function PackageEditModal({ item, cartItems, onClose, onSave }) {
  const variants = Array.isArray(item.colorVariants) && item.colorVariants.length
    ? item.colorVariants
    : (Array.isArray(item.attributes?.colorVariants) ? item.attributes.colorVariants : []);
  const weightBased = Boolean(item.attributes?.weightBased);
  const unit = item.attributes?.unit || 'piece';
  const quantityStep = weightBased
    ? Math.max(0.001, Number(item.attributes?.quantityStep) || 0.25)
    : Math.max(1, Math.ceil(Number(item.attributes?.quantityStep) || 1));
  const [quantities, setQuantities] = useState(() => Object.fromEntries(
    (item.packageItems || []).map((packageItem) => [packageItem.variantId, String(packageItem.qty)]),
  ));
  const initialVariant = variants.find((variant) => (
    String(variant.id || variant._id || '') === String(item.packageItems?.[0]?.variantId || '')
  ));
  const [selectedColor, setSelectedColor] = useState(String(initialVariant?.color || '').trim());

  const reservedQuantity = (variantId) => cartItems
    .filter((cartItem) => (
      String(cartItem._id || cartItem.id) === String(item._id || item.id)
      && cartItem.cartLineId !== item.cartLineId
    ))
    .reduce((total, cartItem) => {
      if (cartItem.isPackage) {
        return total + (cartItem.packageItems || []).reduce((packageTotal, packageItem) => (
          String(packageItem.variantId || '') === String(variantId)
          && (packageItem.unit || 'piece') === unit
            ? packageTotal + Number(packageItem.qty || 0) * Number(cartItem.qty || 1)
            : packageTotal
        ), 0);
      }

      return String(cartItem.variantId || cartItem.variant_id || '') === String(variantId)
        && (cartItem.unit || 'piece') === unit
        ? total + Number(cartItem.qty || 0)
        : total;
    }, 0);

  const availableQuantity = (variant) => Math.max(
    0,
    getVariantStock(variant, weightBased) - reservedQuantity(variant.id || variant._id || ''),
  );
  const colorOptions = [...variants.reduce((colors, variant) => {
    const name = String(variant.color || '').trim();
    const key = name.toLowerCase();
    if (name && !colors.has(key)) {
      colors.set(key, { name, colorCode: variant.colorCode || '#64748b', available: 0 });
    }
    if (name) colors.get(key).available += availableQuantity(variant);
    return colors;
  }, new Map()).values()];
  const visibleVariants = variants.filter((variant) => {
    const color = String(variant.color || '').trim();
    return colorOptions.length
      ? color.toLowerCase() === selectedColor.toLowerCase()
      : !color;
  });
  const selectedItems = variants
    .map((variant) => {
      const variantId = String(variant.id || variant._id || '');
      const quantity = Number(quantities[variantId]) || 0;
      return {
        variantId,
        variantLabel: [variant.color, variant.size || variant.systemOption].filter(Boolean).join(' / ') || 'Variant',
        qty: quantity,
        unit,
        price: Number(
          variant.price
          ?? item.packageItems?.find((savedItem) => savedItem.variantId === variantId)?.price
          ?? item.packageBasePrice
          ?? item.packageItems?.[0]?.price
          ?? item.price
        ) || 0,
        available: availableQuantity(variant),
      };
    })
    .filter((packageItem) => packageItem.qty > 0);
  const packageTotal = selectedItems.reduce((total, packageItem) => total + packageItem.price * packageItem.qty, 0);
  const packageQuantity = selectedItems.reduce((total, packageItem) => total + packageItem.qty, 0);
  const canSave = selectedItems.length > 0 && selectedItems.every((packageItem) => (
    packageItem.qty <= packageItem.available
    && Math.abs(packageItem.qty / quantityStep - Math.round(packageItem.qty / quantityStep)) <= 1e-8
  ));

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-package-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 sm:p-6">
          <div>
            <h2 id="edit-package-title" className="text-lg font-bold text-slate-900">Customize package</h2>
            <p className="mt-1 text-sm text-slate-600">{item.name}</p>
          </div>
          <button type="button" aria-label="Close package editor" onClick={onClose} className="rounded-full bg-slate-100 px-3 py-1 text-xl text-slate-600">×</button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {colorOptions.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">
                Color: <span className="font-normal">{colorOptions.find((color) => color.name.toLowerCase() === selectedColor.toLowerCase())?.name || 'Select color'}</span>
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Choose package color">
                {colorOptions.map((color) => {
                  const isActive = color.name.toLowerCase() === selectedColor.toLowerCase();
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        isActive
                          ? 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: color.colorCode }} />
                      <span>{color.name}</span>
                      <span className="text-[10px] text-slate-500">{formatQuantity(color.available)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {visibleVariants.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="hidden grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-4 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500 sm:grid">
                <span>Size / variant</span><span>Price</span><span>Available</span><span>Quantity</span>
              </div>
              <div className="divide-y divide-slate-100">
                {visibleVariants.map((variant, index) => {
                  const variantId = String(variant.id || variant._id || '');
                  const label = [variant.size || variant.systemOption].filter(Boolean).join(' / ') || `Option ${index + 1}`;
                  const available = availableQuantity(variant);
                  const price = Number(
                    variant.price
                    ?? item.packageItems?.find((savedItem) => savedItem.variantId === variantId)?.price
                    ?? item.packageBasePrice
                    ?? item.packageItems?.[0]?.price
                    ?? item.price
                  ) || 0;
                  return (
                    <div key={variantId || index} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:gap-4 sm:px-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{label}</p>
                        <p className="mt-0.5 text-xs text-slate-500 sm:hidden">
                          ৳{price.toLocaleString('en-BD')} · {formatQuantity(available)} {unit} available
                        </p>
                      </div>
                      <span className="hidden text-sm font-medium text-slate-700 sm:block">৳{price.toLocaleString('en-BD')}</span>
                      <span className="hidden text-xs text-slate-500 sm:block">{formatQuantity(available)} {unit}</span>
                      <input
                        type="number"
                        min="0"
                        max={available}
                        step={quantityStep}
                        value={quantities[variantId] ?? ''}
                        disabled={available < quantityStep}
                        onChange={(event) => setQuantities((current) => ({
                          ...current,
                          [variantId]: event.target.value,
                        }))}
                        aria-label={`${label} package quantity`}
                        className="w-24 rounded-lg border border-slate-300 p-2 text-sm disabled:bg-slate-100"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">There are no variants available for this color.</p>
          )}

          {selectedItems.length > 0 && (
            <div className="rounded-xl bg-orange-50 p-3">
              <p className="text-xs font-bold text-orange-900">Package summary</p>
              <ul className="mt-2 space-y-1">
                {selectedItems.map((packageItem) => (
                  <li key={packageItem.variantId} className="flex justify-between gap-3 text-xs text-slate-700">
                    <span>{packageItem.variantLabel} × {formatQuantity(packageItem.qty)} {unit}</span>
                    <span className="shrink-0 font-semibold">৳{(packageItem.price * packageItem.qty).toLocaleString('en-BD')}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex justify-between border-t border-orange-200 pt-2 text-sm font-bold text-orange-900">
                <span>Total ({formatQuantity(packageQuantity)} {unit})</span>
                <span>৳{packageTotal.toLocaleString('en-BD')}</span>
              </p>
            </div>
          )}
        </div>

        <footer className="border-t border-slate-200 p-4 sm:p-6">
          <button
            type="button"
            disabled={!canSave}
            onClick={() => onSave(selectedItems, packageTotal)}
            className="w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Save Package · ৳{packageTotal.toLocaleString('en-BD')}
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
