'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ClipboardList, PackageCheck, Truck, Users } from 'lucide-react';
import { managementAPI } from '../../../services/apiService';

const statusLabel = (status) => String(status || 'pending').replaceAll('_', ' ');

export default function AdminOrderManagementDashboard({ navigateTo }) {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await managementAPI.getOrders();
      setOrders(data.data || []);
      setTotal(Number(data.total ?? data.data?.length ?? 0));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Order dashboard data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pending = orders.filter((order) => ['pending', 'new', 'confirmed'].includes(String(order.status).toLowerCase())).length;
  const processing = orders.filter((order) => ['processing', 'shipped'].includes(String(order.status).toLowerCase())).length;
  const delivered = orders.filter((order) => ['delivered', 'completed'].includes(String(order.status).toLowerCase())).length;
  const quickLinks = [
    ['admin-orders', 'View and process orders', ClipboardList],
    ['admin-challans', 'Manage delivery challans', Truck],
    ['AdminOrderAssignments', 'Assign order tasks', Users],
  ];

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Fulfilment workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Order Management</h1><p className="mt-2 text-sm text-slate-500">Review incoming orders, update fulfilment, prepare challans, and assign work.</p></div><button type="button" onClick={() => navigateTo('admin-orders')} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"><ClipboardList size={16} />Open order list</button></header>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Summary icon={ClipboardList} label="All orders" value={loading ? '…' : total} /><Summary icon={PackageCheck} label="Pending in latest orders" value={loading ? '…' : pending} /><Summary icon={Truck} label="Processing / shipped" value={loading ? '…' : processing} /><Summary icon={PackageCheck} label="Delivered / completed" value={loading ? '…' : delivered} /></div>
      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="font-bold text-slate-900">Latest orders</h2><p className="mt-1 text-xs text-slate-500">Recent order activity from the store.</p></div><button type="button" onClick={load} className="text-sm font-semibold text-blue-700">Refresh</button></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading orders…</p> : orders.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No orders have been placed yet.</p> : <div className="divide-y divide-slate-100">{orders.slice(0, 8).map((order) => <button type="button" key={order.id} onClick={() => navigateTo('admin-orders')} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50"><span><span className="block text-sm font-semibold text-slate-800">{order.order_number || `Order #${order.id}`}</span><span className="mt-0.5 block text-xs text-slate-500">{order.user?.name || order.shipping_name || 'Customer'} · {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Date unavailable'}</span></span><span className="flex items-center gap-3"><span className="text-sm font-semibold text-slate-700">৳{order.total ?? order.grand_total ?? 0}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700">{statusLabel(order.status)}</span></span></button>)}</div>}</article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Order tools</h2><p className="mt-1 text-sm text-slate-500">Open a fulfilment task.</p><div className="mt-4 space-y-2">{quickLinks.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => navigateTo(id)} className="flex w-full items-center justify-between rounded-xl border border-slate-100 px-3.5 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"><span className="flex items-center gap-3"><Icon size={17} className="text-blue-600" />{label}</span><ArrowRight size={15} className="text-slate-400" /></button>)}</div></article>
      </section>
    </section>
  );
}

function Summary({ icon: Icon, label, value }) {
  return <article className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Icon size={19} /></span><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-0.5 text-2xl font-bold text-slate-900">{value}</p></div></article>;
}
