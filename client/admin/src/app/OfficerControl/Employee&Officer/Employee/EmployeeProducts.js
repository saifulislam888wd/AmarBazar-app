'use client';

import { useCallback, useEffect, useState } from 'react';
import { managementAPI } from '../../../../services/apiService';

const makeDraft = (product) => ({
  name: product.name || '',
  sku: product.sku || '',
  description: product.description || '',
  image_url: product.image_url || '',
  price: product.price ?? '',
  stock: product.stock ?? 0,
  is_active: product.is_active !== false,
});

export default function EmployeeProducts() {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadProducts = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const { data } = await managementAPI.getEmployeeTasks();
      const officeProducts = data.products || [];
      setProducts(officeProducts);
      setDrafts(Object.fromEntries(officeProducts.map((product) => [product.id, makeDraft(product)])));
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Products for your office layer could not be loaded.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(true);
  }, [loadProducts]);

  const updateDraft = (productId, field, value) => setDrafts((current) => ({
    ...current,
    [productId]: { ...current[productId], [field]: value },
  }));

  const saveProduct = async (product) => {
    const draft = drafts[product.id];
    setSaving(product.id);
    setError('');
    setNotice('');
    try {
      await managementAPI.updateEmployeeProduct(product.id, {
        ...draft,
        price: Number(draft.price),
        stock: Number(draft.stock),
      });
      setNotice(`${draft.name} updated.`);
      await loadProducts();
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Product could not be updated.');
    } finally {
      setSaving('');
    }
  };

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Product Management</p><h1 className="mt-1 text-2xl font-bold text-slate-800">All products</h1><p className="mt-1 text-sm text-slate-500">Manage products in your office layer.</p></div>
        <span className="rounded-full bg-orange-100 px-3 py-1.5 text-sm font-semibold text-orange-800">{products.length} products</span>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      {loading ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Loading products…</div> : products.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">There are no products yet.</div> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Visibility</th><th className="px-4 py-3">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => {
                const draft = drafts[product.id] || makeDraft(product);
                return <tr key={product.id} className="align-top">
                  <td className="min-w-72 px-4 py-3">
                    <div className="flex items-center gap-3">{product.image_url ? <img src={product.image_url} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <span className="h-11 w-11 rounded-lg bg-slate-100" />}<div><p className="font-semibold text-slate-800">{product.name}</p><p className="text-xs text-slate-400">{product.sku || 'No SKU'}</p></div></div>
                    <label className="mt-3 block text-xs font-medium text-slate-500">Name<input aria-label={`Name for ${product.name}`} value={draft.name} onChange={(event) => updateDraft(product.id, 'name', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800" /></label>
                    <label className="mt-2 block text-xs font-medium text-slate-500">SKU<input aria-label={`SKU for ${product.name}`} value={draft.sku} onChange={(event) => updateDraft(product.id, 'sku', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800" /></label>
                    <label className="mt-2 block text-xs font-medium text-slate-500">Image URL<input aria-label={`Image URL for ${product.name}`} value={draft.image_url} onChange={(event) => updateDraft(product.id, 'image_url', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800" /></label>
                    <label className="mt-2 block text-xs font-medium text-slate-500">Description<textarea aria-label={`Description for ${product.name}`} value={draft.description} onChange={(event) => updateDraft(product.id, 'description', event.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm text-slate-800" /></label>
                  </td>
                  <td className="px-4 py-3"><label className="sr-only" htmlFor={`employee-price-${product.id}`}>Price</label><input id={`employee-price-${product.id}`} type="number" min="0" step="1" value={draft.price} onChange={(event) => updateDraft(product.id, 'price', event.target.value)} className="w-28 rounded-lg border border-slate-200 p-2" /></td>
                  <td className="px-4 py-3"><label className="sr-only" htmlFor={`employee-stock-${product.id}`}>Stock</label><input id={`employee-stock-${product.id}`} type="number" min="0" step="1" value={draft.stock} onChange={(event) => updateDraft(product.id, 'stock', event.target.value)} className="w-24 rounded-lg border border-slate-200 p-2" /></td>
                  <td className="px-4 py-3"><label className="inline-flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.is_active} onChange={(event) => updateDraft(product.id, 'is_active', event.target.checked)} />Active</label></td>
                  <td className="px-4 py-3"><button type="button" disabled={saving === product.id} onClick={() => saveProduct(product)} className="whitespace-nowrap rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60">{saving === product.id ? 'Saving…' : 'Save changes'}</button></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
