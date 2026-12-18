'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminSidebarAPI } from '../../../services/apiService';

const emptyForm = { name: '', icon: '📁', parent_id: '' };
const standardOfficeLevels = [
  { id: 'Product', name: 'Product Management', icon: '📦', detail: 'Products, categories, and brands' },
  { id: 'Order', name: 'Order Management', icon: '🧾', detail: 'Orders, fulfilment, and challans' },
  { id: 'Customer', name: 'Customer Management', icon: '👥', detail: 'Customer accounts and storefront view' },
  { id: 'Financial', name: 'Financial Management', icon: '💳', detail: 'Sales reports and expenses' },
  { id: 'SupportReviews', name: 'Support Management', icon: '💬', detail: 'Customer conversations and reviews' },
  { id: 'Inventory', name: 'Inventory Management', icon: '🏬', detail: 'Stock, warehouses, and suppliers' },
  { id: 'Marketing', name: 'Marketing Management', icon: '📣', detail: 'Promotions, banners, and campaigns' },
  { id: 'AdminStaffOverview', name: 'Staff Management', icon: '🧑‍💼', detail: 'Employees, positions, and assignments' },
];

export default function AdminOfficeLevels({ navigateTo }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminSidebarAPI.getAll();
      setItems(data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'অফিস বিভাগের তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  const byId = useMemo(() => new Map(items.map((item) => [String(item.id), item])), [items]);
  const getDepth = useCallback((item) => {
    let depth = 0;
    let parent = byId.get(String(item.parent_id || ''));
    while (parent && depth < 20) {
      depth += 1;
      parent = byId.get(String(parent.parent_id || ''));
    }
    return depth;
  }, [byId]);
  const sortedItems = useMemo(() => [...items].sort((a, b) => getDepth(a) - getDepth(b) || a.name.localeCompare(b.name)), [items, getDepth]);

  const resetForm = () => { setForm(emptyForm); setEditingId(''); };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = { name: form.name.trim(), icon: form.icon.trim(), parent_id: form.parent_id || null };
    try {
      if (editingId) await adminSidebarAPI.update(editingId, payload);
      else await adminSidebarAPI.create(payload);
      setNotice(editingId ? 'অফিস বিভাগ আপডেট হয়েছে।' : 'নতুন অফিস বিভাগ তৈরি হয়েছে।');
      resetForm();
      await loadItems();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'তথ্য সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };
  const editItem = (item) => {
    setEditingId(String(item.id));
    setForm({ name: item.name || '', icon: item.icon || '📁', parent_id: item.parent_id || '' });
    setNotice('');
  };
  const deleteItem = async (item) => {
    if (!window.confirm(`“${item.name}” বিভাগটি মুছে ফেলবেন? এর অধীনে থাকা বিভাগগুলো মূল স্তরে চলে যাবে।`)) return;
    try {
      await adminSidebarAPI.delete(item.id);
      setNotice('বিভাগ মুছে ফেলা হয়েছে।');
      if (editingId === String(item.id)) resetForm();
      await loadItems();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'বিভাগটি মুছে ফেলা যায়নি।');
    }
  };

  return <section className="space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Admin structure</p><h1 className="mt-1 text-2xl font-bold text-slate-800">অফিস বিভাগ তৈরি ও পরিচালনা</h1><p className="mt-2 text-sm text-slate-600">প্রোডাক্ট, অর্ডার, ফিন্যান্সসহ অফিসের বিভাগ ও অধীনস্থ স্তর তৈরি করুন। বিভাগগুলো অ্যাডমিন সাইডবারে দেখাবে।</p></header>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{standardOfficeLevels.map((level) => <button key={level.id} type="button" onClick={() => navigateTo?.(level.id)} className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"><span className="text-2xl">{level.icon}</span><h2 className="mt-3 font-bold text-slate-800 group-hover:text-orange-700">{level.name}</h2><p className="mt-1 text-sm text-slate-500">{level.detail}</p><span className="mt-3 inline-block text-xs font-bold text-orange-600">Open management →</span></button>)}</div>
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-[1fr_100px_1fr_auto] md:items-end">
      <label className="text-sm font-semibold text-slate-700">বিভাগের নাম<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="যেমন: Product Management" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-orange-500" /></label>
      <label className="text-sm font-semibold text-slate-700">আইকন<input value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} maxLength={8} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-center text-xl" /></label>
      <label className="text-sm font-semibold text-slate-700">মূল বিভাগ (ঐচ্ছিক)<select value={form.parent_id} onChange={(event) => setForm({ ...form, parent_id: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal"><option value="">প্রধান বিভাগ</option>{sortedItems.filter((item) => String(item.id) !== editingId).map((item) => <option key={item.id} value={item.id}>{'　'.repeat(getDepth(item))}{item.icon} {item.name}</option>)}</select></label>
      <div className="flex gap-2"><button disabled={saving} className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? 'সংরক্ষণ…' : editingId ? 'আপডেট' : 'তৈরি করুন'}</button>{editingId && <button type="button" onClick={resetForm} className="rounded-xl border px-4 py-2.5 text-sm font-semibold">বাতিল</button>}</div>
    </form>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b p-4"><h2 className="font-bold text-slate-800">তৈরি করা বিভাগ</h2><button type="button" onClick={loadItems} className="text-sm font-semibold text-orange-700">রিফ্রেশ</button></div>{loading ? <p className="p-6 text-center text-sm text-slate-500">লোড হচ্ছে…</p> : sortedItems.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">এখনো কোনো কাস্টম বিভাগ তৈরি হয়নি।</p> : <ul className="divide-y divide-slate-100">{sortedItems.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 p-4"><div className="flex min-w-0 items-center gap-3" style={{ marginLeft: `${Math.min(getDepth(item), 8) * 18}px` }}><span className="text-xl">{item.icon || '📁'}</span><div className="min-w-0"><p className="truncate font-semibold text-slate-800">{item.name}</p><p className="text-xs text-slate-500">{byId.get(String(item.parent_id || ''))?.name || 'প্রধান বিভাগ'}</p></div></div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => editItem(item)} className="rounded-lg border px-3 py-1.5 text-sm font-semibold">সম্পাদনা</button><button type="button" onClick={() => deleteItem(item)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-700">মুছুন</button></div></li>)}</ul>}</div>
  </section>;
}
