'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, FileText, Image, LayoutTemplate, Pencil, Trash2, UploadCloud } from 'lucide-react';
import { campaignBannerAPI, cmsAPI, giftAPI, uploadAPI } from '../../services/apiService';

const getRows = (response) => response?.data?.data || [];
const getError = (error) => error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(' ') : error.response?.data?.message || 'The request could not be completed.';
const fieldClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const buttonClass = 'rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
const blankPage = () => ({ title: '', slug: '', content: '', meta_description: '', status: 'draft' });
const blankPost = () => ({ title: '', slug: '', excerpt: '', content: '', cover_image: '', status: 'draft', published_at: '' });

export function AdminCMSDashboard({ navigateTo }) {
  const [stats, setStats] = useState({ pages: 0, blogs: 0, media: 0, banners: 0 });
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([cmsAPI.getPages(), cmsAPI.getBlogPosts(), cmsAPI.getMediaAssets(), campaignBannerAPI.getAllForAdmin()])
      .then(([pages, blogs, media, banners]) => setStats({ pages: getRows(pages).length, blogs: getRows(blogs).length, media: getRows(media).length, banners: banners.data?.data?.length || 0 }))
      .catch((requestError) => setError(getError(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    ['StaticPages', 'Static pages', 'Create About, Contact, policy, and other information pages.', FileText, stats.pages],
    ['Blogs', 'Blogs & articles', 'Draft and publish store announcements and articles.', FileText, stats.blogs],
    ['MediaLibrary', 'Media library', 'Upload, label, and reuse image assets.', Image, stats.media],
    ['ThemeCustomizer', 'Theme customizer', 'Save brand colors, logo, announcement, and layout preferences.', LayoutTemplate, ''],
    ['AdminHeroSlides', 'Customer entry banners', 'Manage customer popup promotions and campaign images.', Image, stats.banners],
  ];
  return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">Storefront content</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Content & Design (CMS)</h1><p className="mt-2 text-sm text-slate-500">Manage site pages, editorial posts, media assets, and appearance settings.</p></header>{error && <Notice error>{error}</Notice>}<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([id, title, description, Icon, count]) => <button key={id} type="button" onClick={() => navigateTo(id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md"><div className="flex items-start justify-between"><span className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><Icon size={20} /></span>{count !== '' && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{loading ? '…' : count}</span>}</div><h2 className="mt-4 font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-violet-700">Open page <ArrowRight size={14} /></span></button>)}</div></section>;
}

export function CMSWorkspace({ page, navigateTo }) {
  if (page === 'StaticPages') return <StaticPages />;
  if (page === 'Blogs') return <BlogPosts />;
  if (page === 'MediaLibrary') return <MediaLibrary />;
  if (page === 'ThemeCustomizer') return <ThemeCustomizer />;
  return <AdminCMSDashboard navigateTo={navigateTo} />;
}

function StaticPages() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(blankPage()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(getRows(await cmsAPI.getPages())); setError(''); } catch (e) { setError(getError(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(blankPage()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { if (editId) await cmsAPI.updatePage(editId, form); else await cmsAPI.createPage(form); setNotice('Page saved.'); reset(); await load(); } catch (e) { setError(getError(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete page “${item.title}”?`)) return; try { await cmsAPI.deletePage(item.id); await load(); } catch (e) { setError(getError(e)); } };
  return <Workspace title="Static Pages" subtitle="Create and maintain informational site pages.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"><Field label="Page title"><input required maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, ...(editId ? {} : { slug: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }) })} className={fieldClass} /></Field><Field label="URL slug"><input required maxLength={180} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={fieldClass} placeholder="about-us" /></Field><Field label="Page content"><textarea rows={8} maxLength={100000} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className={fieldClass} /></Field><div className="space-y-3"><Field label="Meta description"><textarea rows={3} maxLength={320} value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} className={fieldClass} /></Field><Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={fieldClass}><option value="draft">Draft</option><option value="published">Published</option></select></Field></div>{error && <div className="sm:col-span-2"><Notice error>{error}</Notice></div>}{notice && <div className="sm:col-span-2"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2"><button disabled={busy} className={buttonClass}>{editId ? 'Save page' : 'Create page'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div></form>
    <Listing title="Pages" loading={loading} empty="No static pages yet.">{items.map((item) => <Row key={item.id} title={item.title} detail={`/${item.slug}`} status={item.status} onEdit={() => { setEditId(item.id); setForm({ ...blankPage(), ...item }); }} onDelete={() => remove(item)} />)}</Listing>
    <p className="text-xs text-slate-500">Pages are stored in the CMS. Public page routing is not connected to these records yet.</p>
  </Workspace>;
}

function BlogPosts() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(blankPost()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [uploading, setUploading] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(getRows(await cmsAPI.getBlogPosts())); setError(''); } catch (e) { setError(getError(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(blankPost()); setEditId(null); };
  const uploadCover = async (file) => { if (!file) return; setUploading(true); setError(''); try { const { data } = await uploadAPI.uploadImage(file); setForm((current) => ({ ...current, cover_image: data.imageUrl })); } catch (e) { setError(getError(e)); } finally { setUploading(false); } };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, published_at: form.status === 'published' ? (form.published_at || new Date().toISOString()) : null, cover_image: form.cover_image || null }; if (editId) await cmsAPI.updateBlogPost(editId, payload); else await cmsAPI.createBlogPost(payload); setNotice('Blog post saved.'); reset(); await load(); } catch (e) { setError(getError(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete article “${item.title}”?`)) return; try { await cmsAPI.deleteBlogPost(item.id); await load(); } catch (e) { setError(getError(e)); } };
  return <Workspace title="Blogs & Articles" subtitle="Write and organize articles, announcements, and editorial posts.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"><Field label="Article title"><input required maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, ...(editId ? {} : { slug: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }) })} className={fieldClass} /></Field><Field label="URL slug"><input required maxLength={180} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={fieldClass} /></Field><Field label="Excerpt"><textarea rows={3} maxLength={2000} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className={fieldClass} /></Field><div><Field label="Cover image URL"><input type="url" value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} className={fieldClass} /></Field><label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"><UploadCloud size={15} />{uploading ? 'Uploading…' : 'Upload cover'}<input hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => uploadCover(e.target.files?.[0])} /></label></div><Field label="Article content"><textarea rows={8} maxLength={100000} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className={fieldClass} /></Field><div><Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={fieldClass}><option value="draft">Draft</option><option value="published">Published</option></select></Field><p className="mt-2 text-xs text-slate-500">Publishing date is set when you save as published.</p></div>{error && <div className="sm:col-span-2"><Notice error>{error}</Notice></div>}{notice && <div className="sm:col-span-2"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2"><button disabled={busy || uploading} className={buttonClass}>{editId ? 'Save article' : 'Create article'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div></form>
    <Listing title="Articles" loading={loading} empty="No blog posts yet.">{items.map((item) => <Row key={item.id} title={item.title} detail={`/${item.slug} · ${item.published_at ? new Date(item.published_at).toLocaleDateString() : 'Not published'}`} status={item.status} onEdit={() => { setEditId(item.id); setForm({ ...blankPost(), ...item, published_at: item.published_at || '' }); }} onDelete={() => remove(item)} />)}</Listing>
    <p className="text-xs text-slate-500">Posts are stored in the CMS. A public blog listing and article route are not connected yet.</p>
  </Workspace>;
}

function MediaLibrary() {
  const [items, setItems] = useState([]); const [name, setName] = useState(''); const [altText, setAltText] = useState(''); const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true); const [uploading, setUploading] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(getRows(await cmsAPI.getMediaAssets())); setError(''); } catch (e) { setError(getError(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const upload = async (file) => { if (!file) return; setUploading(true); setError(''); setNotice(''); try { const { data } = await uploadAPI.uploadImage(file); const imageName = name.trim() || file.name; await cmsAPI.createMediaAsset({ name: imageName, url: data.imageUrl, alt_text: altText || null, media_type: 'image' }); setUrl(''); setName(''); setAltText(''); setNotice('Image uploaded to the media library.'); await load(); } catch (e) { setError(getError(e)); } finally { setUploading(false); } };
  const addExisting = async (event) => { event.preventDefault(); setError(''); setNotice(''); try { await cmsAPI.createMediaAsset({ name, url, alt_text: altText || null, media_type: 'image' }); setName(''); setUrl(''); setAltText(''); setNotice('Image added to the media library.'); await load(); } catch (e) { setError(getError(e)); } };
  const remove = async (item) => { if (!window.confirm(`Remove “${item.name}” from the library? The uploaded file itself will remain on storage.`)) return; try { await cmsAPI.deleteMediaAsset(item.id); await load(); } catch (e) { setError(getError(e)); } };
  return <Workspace title="Media Library" subtitle="Upload and catalog image assets for pages, articles, products, and banners.">
    <div className="grid gap-4 rounded-2xl border bg-white p-5 md:grid-cols-2"><div><h2 className="font-bold text-slate-900">Upload an image</h2><p className="mt-1 text-sm text-slate-500">JPG, PNG, or WebP. Uploaded images are stored in public media storage.</p><label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white"><UploadCloud size={16} />{uploading ? 'Uploading…' : 'Choose image'}<input hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} /></label></div><form onSubmit={addExisting} className="space-y-3"><h2 className="font-bold text-slate-900">Add an existing URL</h2><Field label="Asset name"><input required maxLength={180} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} /></Field><Field label="Image URL"><input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={fieldClass} /></Field><Field label="Alt text"><input maxLength={240} value={altText} onChange={(e) => setAltText(e.target.value)} className={fieldClass} /></Field><button className={buttonClass}>Add to library</button></form></div>
    {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Saved assets</h2><span className="text-xs text-slate-500">{items.length} files</span></div>{loading ? <p className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Loading media…</p> : !items.length ? <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">No media assets saved.</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((item) => <article key={item.id} className="overflow-hidden rounded-xl border bg-white"><img src={item.url} alt={item.alt_text || item.name} className="h-40 w-full bg-slate-100 object-cover" /><div className="flex items-start justify-between gap-3 p-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{item.name}</p><p className="mt-1 truncate text-xs text-slate-500">{item.url}</p></div><button type="button" onClick={() => remove(item)} aria-label={`Remove ${item.name}`} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={15} /></button></div></article>)}</div>}</section>
  </Workspace>;
}

function ThemeCustomizer() {
  const [form, setForm] = useState({ brand_name: 'AmarBazar', primary_color: '#f97316', accent_color: '#0f172a', logo_url: '', announcement: '', homepage_layout: 'standard' });
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [uploading, setUploading] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { cmsAPI.getThemeSettings().then(({ data }) => { if (data.data) setForm((current) => ({ ...current, ...data.data })); }).catch((e) => setError(getError(e))).finally(() => setLoading(false)); }, []);
  const uploadLogo = async (file) => { if (!file) return; setUploading(true); setError(''); try { const { data } = await uploadAPI.uploadImage(file); setForm((current) => ({ ...current, logo_url: data.imageUrl })); } catch (e) { setError(getError(e)); } finally { setUploading(false); } };
  const save = async (event) => { event.preventDefault(); setSaving(true); setError(''); setNotice(''); try { const { data } = await cmsAPI.updateThemeSettings({ ...form, logo_url: form.logo_url || null, announcement: form.announcement || null }); setForm((current) => ({ ...current, ...data.data })); setNotice('Appearance settings saved.'); } catch (e) { setError(getError(e)); } finally { setSaving(false); } };
  return <Workspace title="Theme & Layout Builder" subtitle="Save brand appearance and homepage layout preferences.">
    <form onSubmit={save} className="grid gap-4 rounded-2xl border bg-white p-5 md:grid-cols-2">{loading ? <p className="text-sm text-slate-500">Loading theme settings…</p> : <>
      <Field label="Brand name"><input required maxLength={120} value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} className={fieldClass} /></Field>
      <Field label="Homepage layout"><select value={form.homepage_layout} onChange={(e) => setForm({ ...form, homepage_layout: e.target.value })} className={fieldClass}><option value="standard">Standard</option><option value="compact">Compact</option><option value="wide">Wide</option></select></Field>
      <Field label="Primary color"><span className="mt-1.5 flex gap-2"><input type="color" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className="h-11 w-16 rounded border p-1" /><input required pattern="^#[0-9A-Fa-f]{6}$" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className={`${fieldClass} mt-0`} /></span></Field>
      <Field label="Accent color"><span className="mt-1.5 flex gap-2"><input type="color" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className="h-11 w-16 rounded border p-1" /><input required pattern="^#[0-9A-Fa-f]{6}$" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className={`${fieldClass} mt-0`} /></span></Field>
      <Field label="Logo URL"><input type="url" value={form.logo_url || ''} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} className={fieldClass} /></Field>
      <div><p className="mb-1.5 text-sm font-medium text-slate-700">Logo upload</p><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold"><UploadCloud size={15} />{uploading ? 'Uploading…' : 'Upload logo'}<input hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => uploadLogo(e.target.files?.[0])} /></label></div>
      <Field label="Announcement text"><input maxLength={320} value={form.announcement || ''} onChange={(e) => setForm({ ...form, announcement: e.target.value })} className={fieldClass} /></Field>
      {form.logo_url && <img src={form.logo_url} alt="Logo preview" className="h-16 max-w-48 object-contain" />}
      {error && <div className="md:col-span-2"><Notice error>{error}</Notice></div>}{notice && <div className="md:col-span-2"><Notice>{notice}</Notice></div>}
      <div className="md:col-span-2"><button disabled={saving || uploading} className={buttonClass}>{saving ? 'Saving…' : 'Save appearance settings'}</button></div>
    </>}</form>
    <p className="text-xs leading-5 text-slate-500">These appearance preferences are saved in the CMS. Applying the selected colors and layout across the live storefront is not connected yet.</p>
  </Workspace>;
}

function Workspace({ title, subtitle, children }) { return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">Content & Design (CMS)</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></header>{children}</section>; }
function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
function Listing({ title, loading, empty, children }) { return <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading…</p> : children.length ? <div className="divide-y">{children}</div> : <p className="p-8 text-center text-sm text-slate-500">{empty}</p>}</section>; }
function Row({ title, detail, status, onEdit, onDelete }) { return <article className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-semibold text-slate-800">{title}</p><p className="mt-1 truncate text-sm text-slate-500">{detail}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">{status}</span><button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="rounded-lg border p-2"><Pencil size={15} /></button><button type="button" onClick={onDelete} aria-label={`Delete ${title}`} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={15} /></button></div></article>; }
function Notice({ children, error = false }) { return <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }
const secondary = 'rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700';
