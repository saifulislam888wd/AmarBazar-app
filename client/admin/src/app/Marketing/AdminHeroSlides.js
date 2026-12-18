'use client';

import { useCallback, useEffect, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { campaignBannerAPI, productAPI, uploadAPI } from '../../services/apiService';

const blankBanner = () => ({
  title: '',
  notice: '',
  discount_text: '',
  image_url: '',
  media_type: 'image',
  button_text: 'Shop now',
  action_link: 'all-products',
  is_active: false,
  starts_at: '',
  ends_at: '',
});

const localDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function AdminHeroSlides() {
  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blankBanner());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [publishingId, setPublishingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadBanners = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await campaignBannerAPI.getAllForAdmin();
      setBanners(data.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Campaign banners could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const { data } = await productAPI.getAllForAdmin();
      setProducts(data || []);
    } catch {
      setProducts([]);
    }
  }, []);

  useEffect(() => { loadBanners(); loadProducts(); }, [loadBanners, loadProducts]);

  const reset = () => {
    setForm(blankBanner());
    setEditingId(null);
    setError('');
    setNotice('');
  };

  const uploadImage = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { data } = await uploadAPI.uploadProductMedia(file);
      setForm((current) => ({ ...current, image_url: data.url, media_type: data.type }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Banner image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      ...form,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    };
    try {
      if (editingId) await campaignBannerAPI.update(editingId, payload);
      else await campaignBannerAPI.create(payload);
      setNotice(editingId ? 'Campaign banner updated.' : 'Campaign banner created.');
      setForm(blankBanner());
      setEditingId(null);
      await loadBanners();
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Campaign banner could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (banner) => {
    setEditingId(banner.id);
    setForm({ ...blankBanner(), ...banner, starts_at: localDateTime(banner.starts_at), ends_at: localDateTime(banner.ends_at) });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (banner) => {
    if (!window.confirm(`Delete “${banner.title}”?`)) return;
    try {
      await campaignBannerAPI.delete(banner.id);
      if (editingId === banner.id) reset();
      setNotice('Campaign banner deleted.');
      await loadBanners();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Campaign banner could not be deleted.');
    }
  };

  const togglePublish = async (banner) => {
    const publish = !banner.is_active;
    setPublishingId(banner.id);
    setError('');
    setNotice('');
    try {
      await campaignBannerAPI.update(banner.id, {
        title: banner.title,
        notice: banner.notice || null,
        discount_text: banner.discount_text || null,
        image_url: banner.image_url,
        media_type: banner.media_type || 'image',
        button_text: banner.button_text || null,
        action_link: banner.action_link || null,
        is_active: publish,
        starts_at: banner.starts_at || null,
        ends_at: banner.ends_at || null,
      });
      setNotice(publish ? `“${banner.title}” is published on the customer home page.` : `“${banner.title}” has been unpublished.`);
      await loadBanners();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Banner publish status could not be updated.');
    } finally {
      setPublishingId(null);
    }
  };

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <section className="mx-auto max-w-6xl space-y-7">
      <form onSubmit={save} className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Storefront promotion</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-800">Customer entry banner</h1>
            <p className="mt-1 text-sm text-slate-500">Create the notice, offer, or discount customers see when they open the home page.</p>
          </div>
          {editingId && <button type="button" onClick={reset} className="rounded-lg border px-3 py-2 text-sm font-semibold">Cancel edit</button>}
        </header>

        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Banner title *
            <input required maxLength={160} value={form.title} onChange={(event) => setField('title', event.target.value)} className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm font-medium text-slate-700">Discount label
            <input maxLength={160} value={form.discount_text} onChange={(event) => setField('discount_text', event.target.value)} placeholder="Example: Up to 30% off" className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Notice or offer details
            <textarea rows={3} maxLength={1000} value={form.notice} onChange={(event) => setField('notice', event.target.value)} className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm font-medium text-slate-700">Banner image or video *
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-lg border border-orange-200 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50">
                <ImagePlus className="mr-1 inline" size={16} />{uploading ? 'Uploading…' : 'Upload media'}
                <input hidden accept="image/*,video/*" type="file" disabled={uploading} onChange={(event) => uploadImage(event.target.files?.[0])} />
              </label>
              <input required type="url" value={form.image_url} onChange={(event) => setField('image_url', event.target.value)} placeholder="Or paste image URL" className="min-w-0 flex-1 rounded-lg border p-2.5" />
            </div>
            {form.image_url && (form.media_type === 'video' ? <video src={form.image_url} controls className="mt-3 h-36 w-full rounded-xl bg-black object-contain sm:w-80" /> : <img src={form.image_url} alt="Banner preview" className="mt-3 h-36 w-full rounded-xl object-cover sm:w-80" />)}
          </label>
          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Button text
              <input maxLength={60} value={form.button_text} onChange={(event) => setField('button_text', event.target.value)} className="mt-1.5 w-full rounded-lg border p-2.5" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Button destination
              <select value={form.action_link} onChange={(event) => setField('action_link', event.target.value)} className="mt-1.5 w-full rounded-lg border bg-white p-2.5">
                <option value="all-products">Browse all products</option>
                <option value="popular-products">Popular products</option>
                <option value="offers">Gift offers</option>
                <option value="home">Customer home</option>
                <optgroup label="Open a specific product">
                  {products.map((product) => <option key={product.id} value={`product:${product.id}`}>{product.name}</option>)}
                </optgroup>
              </select>
              <span className="mt-1 block text-xs font-normal text-slate-500">Customers can open the selected product and order it from its product page.</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(event) => setField('is_active', event.target.checked)} />Publish immediately after saving</label>
          </div>
          <label className="text-sm font-medium text-slate-700">Show from
            <input type="datetime-local" value={form.starts_at} onChange={(event) => setField('starts_at', event.target.value)} className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
          <label className="text-sm font-medium text-slate-700">Show until
            <input type="datetime-local" value={form.ends_at} onChange={(event) => setField('ends_at', event.target.value)} className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
        </div>
        <div className="flex justify-end"><button disabled={saving || uploading} className="rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create banner'}</button></div>
      </form>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-800">Saved banners</h2><p className="text-sm text-slate-500">Only active banners inside their scheduled dates are shown to customers.</p></div><button type="button" onClick={reset} className="flex items-center rounded-lg border border-orange-200 px-3 py-2 text-sm font-semibold text-orange-700"><Plus size={16} className="mr-1" />New banner</button></div>
        {loading ? <p className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Loading banners…</p> : banners.length === 0 ? <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">No campaign banners yet.</p> : <div className="grid gap-4 md:grid-cols-2">{banners.map((banner) => <article key={banner.id} className="overflow-hidden rounded-2xl border bg-white">{banner.media_type === 'video' ? <video src={banner.image_url} controls className='h-44 w-full bg-black object-contain' /> : <img src={banner.image_url} alt='' className='h-44 w-full object-cover' />}<div className="space-y-2 p-4"><div className="flex items-start justify-between gap-3"><h3 className="font-bold text-slate-800">{banner.title}</h3><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${banner.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{banner.is_active ? 'Published' : 'Unpublished'}</span></div>{banner.discount_text && <p className="text-sm font-semibold text-orange-700">{banner.discount_text}</p>}{banner.notice && <p className="line-clamp-2 text-sm text-slate-600">{banner.notice}</p>}<div className="flex flex-wrap justify-end gap-2 pt-2"><button type="button" disabled={publishingId !== null} onClick={() => togglePublish(banner)} className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold disabled:cursor-wait disabled:opacity-60 ${banner.is_active ? 'border border-amber-200 text-amber-800 hover:bg-amber-50' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}>{publishingId === banner.id ? 'Updating…' : banner.is_active ? 'Unpublish' : 'Publish'}</button><button type="button" onClick={() => edit(banner)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold text-slate-700"><Pencil size={14} />Edit</button><button type="button" onClick={() => remove(banner)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700"><Trash2 size={14} />Delete</button></div></div></article>)}</div>}
      </section>
    </section>
  );
}
