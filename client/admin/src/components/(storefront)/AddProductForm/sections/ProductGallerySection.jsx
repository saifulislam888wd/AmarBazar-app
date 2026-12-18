import { FileVideo, ImagePlus, Trash2 } from 'lucide-react';

export default function ProductGallerySection({ form, addGalleryImages, setAsPrimaryImage, removeGalleryItem }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-800">Product Gallery</h3>
        <label className="cursor-pointer rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100">
          <ImagePlus className="mr-1 inline" size={16} /> Add Media
          <input
            hidden
            multiple
            accept="image/*,video/*"
            type="file"
            onChange={(e) => {
              addGalleryImages(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
        {form.images[0] ? (
          <img src={form.images[0]} alt="Product cover" className="h-full w-full object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-slate-400">
            <ImagePlus size={32} />
            <span>Add a product photo to preview it here</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        {form.gallery.map((item, index) => {
          const isPrimary = item.type === 'image' && form.images[0] === item.url;
          return (
            <div
              key={`${item.url}-${index}`}
              className={`relative h-20 w-24 overflow-hidden rounded-lg bg-slate-900 ${
                isPrimary ? 'ring-2 ring-orange-500' : ''
              }`}
            >
              {item.type === 'video' ? (
                <video src={item.url} className="h-full w-full object-cover" muted preload="metadata" />
              ) : (
                <img src={item.url} alt="Product upload" className="h-full w-full object-cover" />
              )}
              {item.type === 'video' && (
                <span className="absolute bottom-1 left-1 rounded bg-black/70 p-1 text-white">
                  <FileVideo size={13} />
                </span>
              )}
              {item.type === 'image' && (
                <button
                  type="button"
                  onClick={() => setAsPrimaryImage(item.url)}
                  className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    isPrimary ? 'bg-orange-500 text-white' : 'bg-black/60 text-white'
                  }`}
                >
                  {isPrimary ? 'Cover' : 'Set Cover'}
                </button>
              )}
              <button
                type="button"
                onClick={() => removeGalleryItem(index)}
                className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white"
                aria-label="Remove media"
              >
                <Trash2 size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
