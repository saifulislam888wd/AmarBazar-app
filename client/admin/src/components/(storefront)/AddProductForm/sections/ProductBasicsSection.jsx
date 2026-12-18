import { RefreshCw } from 'lucide-react';

export default function ProductBasicsSection({
  form,
  setForm,
  categories,
  brands,
  handleCategoryChange,
  renderCategories,
  generateSKU,
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h3 className="mb-3 font-semibold text-slate-800">Basic Information</h3>
      {/* Basic Information */}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Product Name *
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Premium Polo Shirt / Smart TV / Organic Honey"
            className="mt-1.5 w-full rounded-lg border p-2.5"
          />
        </label>
  
        <label className="text-sm font-medium text-slate-700">
          Category *
          <select
            required
            value={form.category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border bg-white p-2.5"
          >
            <option value="">Select a category</option>
            {renderCategories(categories)}
          </select>
        </label>

        <label className="text-sm font-medium text-slate-700">
          Brand
          <select
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            className="mt-1.5 w-full rounded-lg border bg-white p-2.5"
          >
            <option value="">No brand</option>
            {brands.map((brand) => (
              <option key={brand.id || brand._id} value={brand.id || brand._id}>
                {brand.name}
              </option>
            ))}
          </select>
        </label>

        <div className="text-sm font-medium text-slate-700">
          SKU Identification No. *
          <div className="mt-1.5 flex gap-2">
            <input
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full rounded-lg border p-2.5"
            />
            <button
              type="button"
              onClick={generateSKU}
              className="flex items-center gap-1 rounded-lg border bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw size={14} /> Auto
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
