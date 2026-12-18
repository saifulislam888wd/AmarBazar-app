import { Trash2 } from 'lucide-react';

export default function ProductContentSection({ form, setForm, blankSpecification }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h3 className="mb-3 font-semibold text-slate-800">Description, Highlights & Specifications</h3>
      {/* Description, Highlights & Specifications */}
      <label className="block text-sm font-medium text-slate-700">
        Full Description
        <textarea
          rows="4"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="mt-1.5 w-full rounded-lg border p-2.5"
        />
      </label>

      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Key Highlights</h3>
            <button
              type="button"
              onClick={() => setForm({ ...form, highlights: [...form.highlights, ''] })}
              className="text-sm font-semibold text-indigo-600"
            >
              + Add
            </button>
          </div>
          {form.highlights.map((h, i) => (
            <div className="mb-2 flex gap-2" key={i}>
              <input
                value={h}
                onChange={(e) =>
                  setForm({ ...form, highlights: form.highlights.map((item, idx) => (idx === i ? e.target.value : item)) })
                }
                className="w-full rounded-lg border p-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, highlights: form.highlights.filter((_, idx) => idx !== i) })}
                className="text-red-600"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Specifications</h3>
            <button
              type="button"
              onClick={() => setForm({ ...form, specifications: [...form.specifications, blankSpecification()] })}
              className="text-sm font-semibold text-indigo-600"
            >
              + Add
            </button>
          </div>
          {form.specifications.map((spec, i) => (
            <div className="mb-2 flex gap-2" key={i}>
              <input
                value={spec.label}
                onChange={(e) =>
                  setForm({
                    ...form,
                    specifications: form.specifications.map((item, idx) =>
                      idx === i ? { ...item, label: e.target.value } : item
                    ),
                  })
                }
                placeholder="Label"
                className="w-1/2 rounded-lg border p-2 text-sm"
              />
              <input
                value={spec.value}
                onChange={(e) =>
                  setForm({
                    ...form,
                    specifications: form.specifications.map((item, idx) =>
                      idx === i ? { ...item, value: e.target.value } : item
                    ),
                  })
                }
                placeholder="Value"
                className="w-1/2 rounded-lg border p-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, specifications: form.specifications.filter((_, idx) => idx !== i) })}
                className="text-red-600"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}
