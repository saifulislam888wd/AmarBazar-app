'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, AlertTriangle, Boxes, FolderTree, Package, Plus } from 'lucide-react';
import { brandAPI, categoryAPI, productAPI } from '../../../services/apiService';

export default function AdminProductManagementDashboard({ navigateTo }) {
  const [products, setProducts] = useState([]);
  const [productCount, setProductCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [brandCount, setBrandCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productResponse, categoryResponse, brandResponse] = await Promise.all([
        productAPI.getAdminPage({ page: 1, perPage: 100 }),
        categoryAPI.getAll(),
        brandAPI.getAllForAdmin(),
      ]);
      setProducts(productResponse.data.data || []);
      setProductCount(productResponse.data.total || 0);
      setCategoryCount(categoryResponse.data?.length || 0);
      setBrandCount(brandResponse.data?.length || 0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Product dashboard data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const lowStock = products.filter((product) => Number(product.stock ?? 0) > 0 && Number(product.stock) <= 5);
  const outOfStock = products.filter((product) => Number(product.stock ?? 0) <= 0);
  const quickLinks = [
    ['AdminProducts', 'Products List', Package],
    ['ProductDetailsList', 'Product Details List', Package],
    ['Product Add', 'Add a product', Plus],
    ['CategoryAdd', 'Manage categories', FolderTree],
    ['BrandAdd', 'Brands & Manufacturers', Boxes],
  ];

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Product Management</h1><p className="mt-2 text-sm text-slate-500">Products, stock, categories, brands, and storefront promotions.</p></div>
      </header>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary icon={Package} label="Products" value={loading ? '…' : productCount} />
        <Summary icon={FolderTree} label="Categories" value={loading ? '…' : categoryCount} />
        <Summary icon={Boxes} label="Brands" value={loading ? '…' : brandCount} />
        <Summary icon={AlertTriangle} label="Low / out of stock" value={loading ? '…' : `${lowStock.length} / ${outOfStock.length}`} accent />
      </div>
      <section className="grid gap-6 xl:grid-cols-[0.5fr_1.5fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Product tools</h2>
          <p className="mt-1 text-sm text-slate-500">Go directly to a catalog task.</p>
          <div className="mt-4 space-y-2">{quickLinks.map(([id, label, Icon]) => 
            <button type="button" key={id} onClick={() => navigateTo(id)} className="flex w-full items-center justify-between rounded-xl border border-slate-100 px-3.5 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50">
              <span className="flex items-center gap-3"><Icon size={17} className="text-orange-600" />{label}</span><ArrowRight size={15} className="text-slate-400" /></button>)}</div></article>
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div><h2 className="font-bold text-slate-900">Recently added products</h2>
            <p className="mt-1 text-xs text-slate-500">Open an item to edit its details and stock.</p></div>
            <button type="button" onClick={() => navigateTo('AdminProducts')} className="text-sm font-semibold text-orange-700">View catalog</button></div>
          {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading catalog…</p> : products.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No products found. Add your first product to get started.</p> : <div className="divide-y divide-slate-100">{products.slice(0, 7).map((product) => <button type="button" key={product.id} onClick={() => navigateTo(`admin-product-edit-${product.id}`)} className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-slate-50"><span className="flex min-w-0 items-center gap-3"><img src={product.image_url || product.images?.[0] || '/placeholder.png'} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 object-cover" /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{product.name}</span><span className="mt-0.5 block text-xs text-slate-500">{product.sku || 'No SKU'} · ৳{product.price}</span></span></span><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${Number(product.stock || 0) <= 5 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>Stock {product.stock ?? 0}</span></button>)}</div>}
        </article>
      </section>
    </section>
  );
}

function Summary({ icon: Icon, label, value, accent = false }) {
  return <article className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><span className={`rounded-xl p-2.5 ${accent ? 'bg-amber-50 text-amber-700' : 'bg-orange-50 text-orange-700'}`}><Icon size={19} /></span><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-0.5 text-2xl font-bold text-slate-900">{value}</p></div></article>;
}
