import { useEffect, useMemo, useState } from 'react';
import { CircleDollarSign, Heart, MapPin, PackageCheck, ShoppingBag, Truck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { orderAPI } from '../../services/apiService';
import OrderReceipt from './OrderReceipt';

const completedStatuses = ['Completed', 'Delivered'];
const activeStatuses = ['Pending', 'Processing', 'Shipped'];
const progressByStatus = { Pending: 15, Processing: 40, Shipped: 75, Completed: 100, Delivered: 100, Cancelled: 0 };
const statusClasses = { Pending: 'bg-amber-100 text-amber-700', Processing: 'bg-blue-100 text-blue-700', Shipped: 'bg-violet-100 text-violet-700', Completed: 'bg-emerald-100 text-emerald-700', Delivered: 'bg-emerald-100 text-emerald-700', Cancelled: 'bg-red-100 text-red-700' };
const money = (value) => `৳${Number(value || 0).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;

const CustomerDashboard = ({ wishlistItems = [], navigateTo }) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const loadOrders = async () => {
      try {
        setIsLoading(true);
        const { data } = await orderAPI.getMyOrders();
        if (isCurrent) setOrders(data || []);
      } catch (requestError) {
        if (isCurrent) setError(requestError.response?.data?.message || 'Unable to load your dashboard information.');
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    loadOrders();
    return () => { isCurrent = false; };
  }, []);

  const overview = useMemo(() => ({
    totalSpent: orders.reduce((sum, order) => sum + Number(order.grandTotal || 0), 0),
    active: orders.filter((order) => activeStatuses.includes(order.orderStatus)),
    completed: orders.filter((order) => completedStatuses.includes(order.orderStatus)),
    cancelled: orders.filter((order) => order.orderStatus === 'Cancelled'),
  }), [orders]);

  const summaryCards = [
    { label: 'Total orders', value: orders.length, note: 'All placed orders', icon: ShoppingBag, tone: 'bg-violet-100 text-violet-700' },
    { label: 'Total spent', value: money(overview.totalSpent), note: 'Your order value', icon: CircleDollarSign, tone: 'bg-emerald-100 text-emerald-700' },
    { label: 'Currently tracking', value: overview.active.length, note: 'Orders in progress', icon: Truck, tone: 'bg-blue-100 text-blue-700' },
    { label: 'Favourite items', value: wishlistItems.length, note: 'Saved for later', icon: Heart, tone: 'bg-rose-100 text-rose-700' },
  ];

  if (selectedOrder) {
    return <OrderReceipt order={selectedOrder} onClose={() => setSelectedOrder(null)} />;
  }

  return <section className="w-full space-y-6 px-3 py-3 sm:px-4 lg:px-6">
    <header className="rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">My dashboard</p><h1 className="mt-2 text-2xl font-bold">Welcome back, {user?.name || 'Customer'}</h1><p className="mt-1 text-sm text-slate-300">Your orders, delivery progress, favourites and account details at a glance.</p></div><button type="button" onClick={() => navigateTo('track-order')} className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600">Track my orders</button></div>
    </header>

    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{summaryCards.map(({ label, value, note, icon: Icon, tone }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-800">{isLoading ? '—' : value}</p><p className="mt-1 text-xs text-slate-400">{note}</p></div><span className={`rounded-xl p-3 ${tone}`}><Icon size={21} /></span></div></article>)}</div>

    <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-slate-800">Order status</h2><p className="mt-1 text-sm text-slate-500">A quick view of every order stage.</p></div><PackageCheck className="text-orange-500" /></div>{isLoading ? <p className="py-10 text-center text-sm text-slate-500">Loading order summary…</p> : !orders.length ? <div className="py-10 text-center"><p className="text-sm text-slate-500">You have not placed an order yet.</p><button type="button" onClick={() => navigateTo('home')} className="mt-3 text-sm font-bold text-orange-600">Start shopping</button></div> : <div className="mt-6 space-y-5">{[{ label: 'Completed', value: overview.completed.length, tone: 'bg-emerald-500' }, { label: 'In progress', value: overview.active.length, tone: 'bg-blue-500' }, { label: 'Cancelled', value: overview.cancelled.length, tone: 'bg-red-400' }].map((item) => <div key={item.label}><div className="mb-2 flex justify-between text-sm text-slate-600"><span>{item.label}</span><b className="text-slate-800">{item.value}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.tone}`} style={{ width: `${orders.length ? (item.value / orders.length) * 100 : 0}%` }} /></div></div>)}</div>}</article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold text-slate-800">Account & delivery</h2><p className="mt-1 text-sm text-slate-500">Your saved checkout information.</p></div><MapPin className="text-orange-500" size={22} /></div><div className="mt-5 space-y-3 text-sm"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Account holder</p><p className="mt-1 font-semibold text-slate-800">{user?.name || '—'}</p></div><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Phone</p><p className="mt-1 text-slate-700">{user?.phone || 'Not added yet'}</p></div><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Delivery address</p><p className="mt-1 text-slate-700">{user?.shippingAddress?.address ? `${user.shippingAddress.address}${user.shippingAddress.city ? `, ${user.shippingAddress.city}` : ''}` : 'Not added yet'}</p></div></div><button type="button" onClick={() => navigateTo('profile')} className="mt-5 w-full rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-700 hover:bg-orange-100">Manage account</button></article>
    </div>

    <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-slate-800">Recent orders & tracking</h2><p className="mt-1 text-sm text-slate-500">Your latest delivery updates.</p></div><button type="button" onClick={() => navigateTo('track-order')} className="text-sm font-bold text-orange-600">View all</button></div>{isLoading ? <p className="py-10 text-center text-sm text-slate-500">Loading orders…</p> : !orders.length ? <p className="py-10 text-center text-sm text-slate-500">No orders to track yet.</p> : <div className="mt-5 space-y-4">{orders.slice(0, 4).map((order) => { const progress = progressByStatus[order.orderStatus] ?? 0; return <div key={order._id} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-slate-800">Order #{order._id?.slice(-6).toUpperCase()}</p><p className="mt-1 text-xs text-slate-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Recent order'} · {money(order.grandTotal)}</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClasses[order.orderStatus] || 'bg-slate-200 text-slate-700'}`}>{order.orderStatus || 'Pending'}</span><button type="button" onClick={() => setSelectedOrder(order)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Invoice</button></div></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-orange-500" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-xs text-slate-500">Delivery progress: {progress}%</p></div>; })}</div>}</article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-slate-800">Favourite list</h2><p className="mt-1 text-sm text-slate-500">Saved products for your next order.</p></div><Heart className="text-rose-500" size={22} /></div>{!wishlistItems.length ? <div className="py-10 text-center"><p className="text-sm text-slate-500">Your favourite list is empty.</p><button type="button" onClick={() => navigateTo('home')} className="mt-3 text-sm font-bold text-orange-600">Browse products</button></div> : <div className="mt-4 divide-y divide-slate-100">{wishlistItems.slice(0, 4).map((item) => { const id = item._id || item.id; return <button type="button" key={id} onClick={() => navigateTo(`product-details-${id}`)} className="flex w-full items-center justify-between gap-3 py-3 text-left"><span className="min-w-0 truncate font-semibold text-slate-700 hover:text-orange-600">{item.name}</span><span className="shrink-0 text-sm font-bold text-orange-600">{money(item.price)}</span></button>; })}</div>}</article>
    </div>
  </section>;
};

export default CustomerDashboard;
