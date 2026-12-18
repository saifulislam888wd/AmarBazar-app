
import { ShieldCheck, CalendarDays, Info } from 'lucide-react';

export default function WarrantyDateSection({ form, setForm }) {
  const warranty = form.warrantyManagement || {};

  const warrantyType = warranty.type || 'no_warranty';

  const hasWarranty = warrantyType !== 'no_warranty';

  const updateWarranty = (key, value) => {
    setForm((previous) => ({
      ...previous,
      warrantyManagement: {
        ...(previous.warrantyManagement || {}),
        [key]: value,
      },
    }));
  };

  const updateDate = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
      ...(key === 'expiryDate'
        ? {
            groceryMeta: {
              ...(previous.groceryMeta || {}),
              expiryDate: value,
            },
          }
        : {}),
    }));
  };

  const productionDate = form.productionDate || '';

  const expiryDate =
    form.expiryDate || form.groceryMeta?.expiryDate || '';

  const invalidExpiry =
    productionDate &&
    expiryDate &&
    expiryDate < productionDate;

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5">

      {/* Section Header */}
      <div className="mb-5 flex items-center gap-2 border-b border-amber-100 pb-3">
        <ShieldCheck size={19} className="text-amber-600" />

        <div>
          <h4 className="text-sm font-bold text-slate-800">
            Warranty & Date Management
          </h4>

          <p className="text-xs text-slate-500">
            ওয়ারেন্টি এবং পণ্যের উৎপাদন ও মেয়াদ সংক্রান্ত তথ্য পরিচালনা করুন।
          </p>
        </div>
      </div>

      <div className="space-y-5">

        {/* Warranty Configuration */}
        <div>
          <h5 className="mb-3 text-xs font-bold text-slate-700">
            Warranty Configuration
          </h5>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* Warranty Type */}
            <label className="text-xs font-semibold text-slate-700">
              Warranty Type

              <select
                value={warrantyType}
                onChange={(e) =>
                  updateWarranty('type', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400"
              >
                <option value="no_warranty">No Warranty</option>
                <option value="brand">Official Brand Warranty</option>
                <option value="seller">Seller Warranty</option>
                <option value="service">Service Warranty</option>
              </select>
            </label>

            {/* Warranty Duration */}
            <label className="text-xs font-semibold text-slate-700">
              Warranty Duration

              <input
                type="number"
                min="1"
                step="1"
                disabled={!hasWarranty}
                value={hasWarranty ? warranty.duration || '' : ''}
                onChange={(e) =>
                  updateWarranty(
                    'duration',
                    e.target.value === '' ? '' : Number(e.target.value)
                  )
                }
                placeholder="e.g. 12"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400 disabled:bg-slate-100"
              />
            </label>

            {/* Duration Unit */}
            <label className="text-xs font-semibold text-slate-700">
              Duration Unit

              <select
                disabled={!hasWarranty}
                value={warranty.durationUnit || 'month'}
                onChange={(e) =>
                  updateWarranty('durationUnit', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400 disabled:bg-slate-100"
              >
                <option value="day">Days</option>
                <option value="month">Months</option>
                <option value="year">Years</option>
              </select>
            </label>

            {/* Warranty Provider */}
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-1">
              Warranty Provider

              <input
                type="text"
                disabled={!hasWarranty}
                value={warranty.provider || ''}
                onChange={(e) =>
                  updateWarranty('provider', e.target.value)
                }
                placeholder="Brand / Seller / Service Center"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400 disabled:bg-slate-100"
              />
            </label>

            {/* Warranty Coverage */}
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
              Warranty Coverage

              <textarea
                rows={2}
                disabled={!hasWarranty}
                value={warranty.coverage || ''}
                onChange={(e) =>
                  updateWarranty('coverage', e.target.value)
                }
                placeholder="Covered parts, repair, replacement..."
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400 disabled:bg-slate-100"
              />
            </label>

            {/* Warranty Exclusions */}
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
              Warranty Exclusions

              <textarea
                rows={2}
                disabled={!hasWarranty}
                value={warranty.exclusions || ''}
                onChange={(e) =>
                  updateWarranty('exclusions', e.target.value)
                }
                placeholder="Physical damage, misuse, unauthorized repair..."
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400 disabled:bg-slate-100"
              />
            </label>

          </div>
        </div>

        {/* Automatic Warranty Activation Information */}
        {hasWarranty && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">

            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-emerald-600" />

              <h5 className="text-xs font-bold text-emerald-800">
                Automatic Warranty Activation
              </h5>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-emerald-700">
              কাস্টমারের অর্ডারের পণ্য সফলভাবে ডেলিভারি হওয়ার পর
              ওয়ারেন্টি স্বয়ংক্রিয়ভাবে চালু হবে।
              ডেলিভারির তারিখ থেকে নির্ধারিত Warranty Duration অনুযায়ী
              মেয়াদ শেষের তারিখ গণনা করা হবে।
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-md bg-white/80 p-2">
                <p className="text-[11px] text-slate-500">
                  Warranty Start
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  After Successful Delivery
                </p>
              </div>

              <div className="rounded-md bg-white/80 p-2">
                <p className="text-[11px] text-slate-500">
                  Warranty Expiry
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Automatically Calculated
                </p>
              </div>
            </div>

          </div>
        )}

        {/* Product Date Management */}
        <div className="border-t border-amber-100 pt-4">

          <div className="mb-3 flex items-center gap-2">
            <CalendarDays size={16} className="text-slate-500" />

            <h5 className="text-xs font-bold text-slate-700">
              Product Date Management
            </h5>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">

            {/* Production Date */}
            <label className="text-xs font-semibold text-slate-700">
              Production / Manufacturing Date

              <input
                type="date"
                max={expiryDate || undefined}
                value={productionDate}
                onChange={(e) =>
                  updateDate('productionDate', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400"
              />
            </label>

            {/* Expiry Date */}
            <label className="text-xs font-semibold text-slate-700">
              Expiry / Best Before Date

              <input
                type="date"
                min={productionDate || undefined}
                value={expiryDate}
                onChange={(e) =>
                  updateDate('expiryDate', e.target.value)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal outline-none focus:border-amber-400"
              />
            </label>

          </div>

          {invalidExpiry && (
            <p className="mt-2 text-xs text-red-600">
              Expiry date cannot be earlier than production date.
            </p>
          )}

          <div className="mt-3 flex items-start gap-2 rounded-lg bg-blue-50 p-3">
            <Info size={15} className="mt-0.5 shrink-0 text-blue-500" />

            <p className="text-xs leading-relaxed text-blue-700">
              উৎপাদন ও মেয়াদ শেষের তারিখ পণ্যের ধরন অনুযায়ী প্রদান করুন।
              এই তারিখগুলো Warranty Start ও End Date থেকে সম্পূর্ণ আলাদা।
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}
