'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, LoaderCircle, RefreshCw } from 'lucide-react';
import { managementAPI } from '../../../../services/apiService';

const tabs = [
  { id: 'all', label: 'à¦¸à¦¬ à¦…à¦°à§à¦¡à¦¾à¦°' },
  { id: 'pending', label: 'à¦¨à¦¤à§à¦¨ / Pending' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'completed', label: 'à¦¸à¦®à§à¦ªà¦¨à§à¦¨' },
  { id: 'cancelled', label: 'à¦¬à¦¾à¦¤à¦¿à¦²' },
];

const actions = {
  new: { status: 'confirmed', label: 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à§à¦¨' },
  pending: { status: 'processing', label: 'à¦ªà§à¦°à¦¸à§‡à¦¸à¦¿à¦‚ à¦¶à§à¦°à§ à¦•à¦°à§à¦¨' },
  confirmed: { status: 'processing', label: 'à¦ªà§à¦°à¦¸à§‡à¦¸à¦¿à¦‚ à¦¶à§à¦°à§ à¦•à¦°à§à¦¨' },
  processing: { status: 'shipped', label: 'à¦¶à¦¿à¦ª à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à§‡à¦›à§‡' },
  shipped: { status: 'delivered', label: 'à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à§à¦¨' },
};

const money = (amount) => `à§³${Number(amount || 0).toLocaleString('bn-BD')}`;
const isPending = (status) => ['new', 'pending', 'confirmed'].includes(status);

export default function EmployeeOrders() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [checkedItems, setCheckedItems] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrders = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const { data } = await managementAPI.getEmployeeTasks();
      setOrders(data.orders || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'à¦…à¦°à§à¦¡à¦¾à¦° à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿à¥¤ à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders(true);
    const timer = window.setInterval(() => loadOrders(), 5000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  const visibleOrders = useMemo(() => orders.filter((order) => activeTab === 'all'
    || (activeTab === 'pending' && isPending(order.status))
    || order.status === activeTab), [orders, activeTab]);
  const selectedOrder = orders.find((order) => String(order.id) === String(selectedId));

  const changeStatus = async (order, nextStatus) => {
    setSaving(true);
    setError('');
    try {
      await managementAPI.updateEmployeeOrder(order.id, nextStatus);
      setNotice('à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° à¦¸à§à¦Ÿà§à¦¯à¦¾à¦Ÿà¦¾à¦¸ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤');
      setSelectedId(null);
      setCheckedItems((current) => { const next = { ...current }; delete next[order.id]; return next; });
      await loadOrders();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° à¦¸à§à¦Ÿà§à¦¯à¦¾à¦Ÿà¦¾à¦¸ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿à¥¤');
    } finally {
      setSaving(false);
    }
  };

  const toggleItem = (order, itemId) => setCheckedItems((current) => {
    const checked = current[order.id] || [];
    return { ...current, [order.id]: checked.includes(itemId) ? checked.filter((id) => id !== itemId) : [...checked, itemId] };
  });

  const renderAction = (order) => {
    const action = actions[order.status];
    if (!action) return null;
    const checked = checkedItems[order.id] || [];
    const allChecked = (order.items || []).length > 0 && order.items.every((item) => checked.includes(item.id));
    const requiresChecks = action.status === 'processing';
    return <button type="button" disabled={saving || (requiresChecks && !allChecked)} title={requiresChecks && !allChecked ? 'à¦ªà§à¦°à¦¤à¦¿à¦Ÿà¦¿ à¦ªà¦£à§à¦¯ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§‡ à¦Ÿà¦¿à¦• à¦¦à¦¿à¦¨' : ''} onClick={() => changeStatus(order, action.status)} className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'à¦†à¦ªà¦¡à§‡à¦Ÿ à¦¹à¦šà§à¦›à§‡â€¦' : action.label}</button>;
  };

  if (selectedOrder) {
    const checked = checkedItems[selectedOrder.id] || [];
    return <section className="mx-auto max-w-5xl space-y-5">
      <button type="button" onClick={() => setSelectedId(null)} className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700"><ChevronLeft size={17} /> à¦…à¦°à§à¦¡à¦¾à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¦¯à¦¼ à¦«à¦¿à¦°à§à¦¨</button>
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border bg-white p-5"><div><p className="text-sm text-slate-500">à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦®à§à¦¬à¦°</p><h1 className="mt-1 text-2xl font-bold text-slate-800">{selectedOrder.order_number}</h1><p className="mt-1 text-sm text-slate-500">{selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('bn-BD') : ''}</p></div><span className="rounded-full bg-orange-50 px-3 py-1.5 text-sm font-semibold capitalize text-orange-700">{selectedOrder.status}</span></div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</p>}
      <div className="grid gap-4 md:grid-cols-2"><article className="rounded-2xl border bg-white p-5"><h2 className="font-bold">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°à§‡à¦° à¦¤à¦¥à§à¦¯</h2><p className="mt-3 text-sm text-slate-700">{selectedOrder.user?.name || selectedOrder.shipping_name}</p><p className="mt-1 text-sm text-slate-600">{selectedOrder.user?.email || ''}</p><p className="mt-1 text-sm text-slate-600">{selectedOrder.shipping_phone}</p></article><article className="rounded-2xl border bg-white p-5"><h2 className="font-bold">à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾</h2><p className="mt-3 text-sm leading-6 text-slate-700">{selectedOrder.shipping_address}<br />{selectedOrder.shipping_city}</p><p className="mt-2 text-sm">à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ: {selectedOrder.payment_method || 'â€”'}</p></article></div>
      <article className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° à¦ªà¦£à§à¦¯</h2><span className="text-sm text-slate-500">{selectedOrder.items?.length || 0}à¦Ÿà¦¿ à¦ªà¦£à§à¦¯</span></div>{isPending(selectedOrder.status) && <p className="mt-1 text-xs text-slate-500">à¦ªà§à¦°à¦¸à§‡à¦¸ à¦•à¦°à¦¾à¦° à¦†à¦—à§‡ à¦ªà§à¦°à¦¤à¦¿à¦Ÿà¦¿ à¦ªà¦£à§à¦¯ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§‡ à¦Ÿà¦¿à¦• à¦¦à¦¿à¦¨à¥¤</p>}<div className="mt-3 divide-y">{(selectedOrder.items || []).map((item) => <div key={item.id} className="flex items-center gap-3 py-3">{isPending(selectedOrder.status) && <button type="button" aria-label="à¦ªà¦£à§à¦¯ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§à¦¨" onClick={() => toggleItem(selectedOrder, item.id)} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border ${checked.includes(item.id) ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 text-transparent'}`}><Check size={16} /></button>}<div className="min-w-0 flex-1"><p className="font-medium text-slate-800">{item.product_name}</p><p className="text-sm text-slate-500">{money(item.unit_price)} Ã— {item.quantity}</p></div><b className="text-sm">{money(item.line_total)}</b></div>)}</div><div className="mt-3 flex justify-between border-t pt-4 font-bold"><span>à¦®à§‹à¦Ÿ</span><span>{money(selectedOrder.total)}</span></div><div className="mt-5 flex justify-end">{renderAction(selectedOrder)}</div></article>
    </section>;
  }

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-800">à¦…à¦°à§à¦¡à¦¾à¦° à¦®à§à¦¯à¦¾à¦¨à§‡à¦œà¦®à§‡à¦¨à§à¦Ÿ</h1><p className="mt-1 text-sm text-slate-500">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°à§‡à¦° à¦…à¦°à§à¦¡à¦¾à¦° à¦¦à§‡à¦–à§à¦¨, à¦ªà¦£à§à¦¯ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à§à¦¨ à¦à¦¬à¦‚ à¦¸à§à¦Ÿà§à¦¯à¦¾à¦Ÿà¦¾à¦¸ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦•à¦°à§à¦¨à¥¤</p></div><button type="button" onClick={() => loadOrders(true)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> à¦°à¦¿à¦«à§à¦°à§‡à¦¶</button></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</p>}
    <div className="flex gap-2 overflow-x-auto border-b border-slate-200" role="tablist">{tabs.map((tab) => { const count = orders.filter((order) => tab.id === 'all' ? true : tab.id === 'pending' ? isPending(order.status) : order.status === tab.id).length; return <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`shrink-0 border-b-2 px-3 py-3 text-sm font-semibold ${activeTab === tab.id ? 'border-orange-500 text-orange-700' : 'border-transparent text-slate-500'}`}>{tab.label}<span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{count}</span></button>; })}</div>
    {loading ? <div className="rounded-xl border bg-white p-10 text-center text-slate-500"><LoaderCircle className="mx-auto mb-2 animate-spin" />à¦…à¦°à§à¦¡à¦¾à¦° à¦²à§‹à¦¡ à¦¹à¦šà§à¦›à§‡â€¦</div> : !visibleOrders.length ? <div className="rounded-xl border bg-white p-10 text-center text-slate-500">à¦à¦‡ à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¦¯à¦¼ à¦•à§‹à¦¨à§‹ à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à§‡à¦‡à¥¤</div> : <div className="overflow-x-auto rounded-xl border bg-white"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">à¦…à¦°à§à¦¡à¦¾à¦°</th><th className="px-4 py-3">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°</th><th className="px-4 py-3">à¦ªà¦£à§à¦¯</th><th className="px-4 py-3">à¦®à§‹à¦Ÿ</th><th className="px-4 py-3">à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ</th><th className="px-4 py-3">à¦¸à§à¦Ÿà§à¦¯à¦¾à¦Ÿà¦¾à¦¸</th><th className="px-4 py-3">à¦•à¦¾à¦œ</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleOrders.map((order) => <tr key={order.id} className="hover:bg-slate-50"><td className="px-4 py-3"><button type="button" onClick={() => { setNotice(''); setSelectedId(order.id); }} className="font-semibold text-orange-700 hover:underline">{order.order_number}</button><span className="mt-1 block text-xs text-slate-400">{order.created_at ? new Date(order.created_at).toLocaleDateString('bn-BD') : ''}</span></td><td className="px-4 py-3">{order.user?.name || order.shipping_name}<span className="mt-1 block text-xs text-slate-500">{order.shipping_phone}</span></td><td className="px-4 py-3">{order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 0}à¦Ÿà¦¿</td><td className="px-4 py-3 font-semibold">{money(order.total)}</td><td className="px-4 py-3">{order.payment_method || 'â€”'}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize">{order.status}</span></td><td className="px-4 py-3"><button type="button" onClick={() => { setNotice(''); setSelectedId(order.id); }} className="rounded-lg border px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">à¦¬à¦¿à¦¸à§à¦¤à¦¾à¦°à¦¿à¦¤</button></td></tr>)}</tbody></table></div>}
  </section>;
}
