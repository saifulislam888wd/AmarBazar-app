import { Sparkles } from 'lucide-react';

export default function ProductSeoSection({ form, setForm, tagInput, setTagInput, handleAddTag }) {
  return (
    <>
      {/* SEO & Tags */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
        <h3 className="flex items-center gap-2 font-semibold text-slate-800">
          <Sparkles size={16} className="text-indigo-600" /> Search Tags & SEO
        </h3>
        <div>
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTag}
            placeholder="Type tag & press Enter..."
            className="w-full rounded-lg border bg-white p-2 text-sm"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {form.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
                #{tag}{' '}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, tags: form.tags.filter((t) => t !== tag) })}
                  className="ml-1 text-indigo-600 hover:text-red-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            placeholder="SEO Meta Title"
            className="rounded-lg border bg-white p-2 text-sm"
          />
          <input
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            placeholder="SEO Meta Description"
            className="rounded-lg border bg-white p-2 text-sm"
          />
        </div>
      </section>
    </>
  );
}
