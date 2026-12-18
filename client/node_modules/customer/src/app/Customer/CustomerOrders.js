import { useEffect, useMemo, useState } from 'react';
import { orderAPI } from '../../services/apiService';
import { useCart } from '../../context/CartContext';
import { getSocket } from '../../services/socket';
import OrderReceipt from './OrderReceipt';

const progressByStatus = { Pending: 0, Processing: 25, Shipped: 65, Completed: 100, Delivered: 100, Cancelled: 0 };
const statusStyle = { Pending: 'bg-slate-100 text-slate-700', Processing: 'bg-amber-100 text-amber-700', Shipped: 'bg-blue-100 text-blue-700', Completed: 'bg-emerald-100 text-emerald-700', Delivered: 'bg-emerald-100 text-emerald-700', Cancelled: 'bg-red-100 text-red-700' };
const orderStatusLabel = (status) => status === 'Completed' ? 'Received' : status;
const orderTabs = [{ id: 'Pending', label: 'Pending' }, { id: 'Received', label: 'Received' }];
const getProgressColor = (progress, isCancelled) => {
  if (isCancelled) return '#ef4444';
  if (progress <= 10) return '#facc15';
  if (progress <= 25) return '#f59e0b';
  if (progress <= 50) return '#f97316';
  if (progress <= 75) return '#fb7185';
  if (progress <= 90) return '#3b82f6';
  return '#22c55e';
};

const CustomerOrders = () => {
  const { addToCart, setIsCartOpen } = useCart();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [activeTab, setActiveTab] = useState('Pending');

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const { data } = await orderAPI.getMyOrders();
        setOrders(data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load your orders.');
      } finally { setIsLoading(false); }
    };
    loadOrders();
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const handleOrderUpdate = (payload) => {
      const updatedOrder = payload?.order || payload;
      if (!updatedOrder?._id) return;

      setOrders((currentOrders) => {
        const exists = currentOrders.some((order) => order._id === updatedOrder._id);
        if (exists) {
          return currentOrders.map((order) => (order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order));
        }
        return [updatedOrder, ...currentOrders];
      });

      setSelectedOrder((currentSelectedOrder) => {
        if (currentSelectedOrder?._id === updatedOrder._id) {
          return updatedOrder;
        }
        return currentSelectedOrder;
      });
    };

    socket.on('order-created', handleOrderUpdate);
    socket.on('order-status-updated', handleOrderUpdate);

    return () => {
      socket.off('order-created', handleOrderUpdate);
      socket.off('order-status-updated', handleOrderUpdate);
    };
  }, []);

  const visibleOrders = useMemo(() => orders.filter((order) => activeTab === 'Received' ? order.orderStatus === 'Completed' : order.orderStatus !== 'Completed'), [activeTab, orders]);

  const reorder = (order) => {
    order.orderItems.forEach((item) => {
      const product = item.product;
      addToCart({
        _id: product?._id || product || item.product,
        id: product?._id || product || item.product,
        name: item.name,
        price: item.price,
        images: product?.images || [],
      }, item.qty, {
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        unit: item.unit || 'piece',
      });
    });
    setIsCartOpen(true);
  };

  const confirmReceipt = async (orderId) => {
    setError('');
    setUpdatingOrderId(orderId);
    try {
      const { data } = await orderAPI.confirmReceived(orderId);
      setOrders((currentOrders) => currentOrders.map((order) => order._id === data._id ? { ...order, ...data } : order));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to confirm receipt.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (selectedOrder) return <OrderReceipt order={selectedOrder} onClose={() => setSelectedOrder(null)} />;

  return <section className="w-full min-h-[calc(100vh-5rem)]">
    <div className="mb-6"><h1 className="text-2xl font-bold text-slate-800">My orders</h1><p className="mt-1 text-sm text-slate-500">View receipts, track delivery progress, or order the same items again.</p></div>
    {orders.length > 0 && <div className="mb-5 flex gap-2 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Order status tabs">{orderTabs.map((tab) => { const tabCount = orders.filter((order) => tab.id === 'Received' ? order.orderStatus === 'Completed' : order.orderStatus !== 'Completed').length; const isActive = activeTab === tab.id; return <button key={tab.id} type="button" role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition ${isActive ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'}`}>{tab.label}<span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${isActive ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>{tabCount}</span></button>; })}</div>}    {isLoading ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">Loading your orders…</div> : error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> : orders.length === 0 ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">You have not placed an order yet.</div> : visibleOrders.length === 0 ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">No {activeTab.toLowerCase()} orders right now.</div> : <div className="space-y-4">{visibleOrders.map((order) => { const progress = progressByStatus[order.orderStatus] ?? 0; const isComplete = ['Completed', 'Delivered'].includes(order.orderStatus); const canReceive = order.orderStatus === 'Delivered'; return <article key={order._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-800">Order #{order._id.slice(-6).toUpperCase()}</p><p className="mt-1 text-xs text-slate-400">{new Date(order.createdAt).toLocaleString()}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[order.orderStatus] || 'bg-slate-100 text-slate-700'}`}>{orderStatusLabel(order.orderStatus)}</span></div><div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[7fr_3fr] md:items-start"><div className="min-w-0 space-y-2 text-sm">{order.orderItems.map((item, index) => <div key={`${item.product?._id || item.product}-${index}`} className="flex items-center justify-between gap-3"><span className="text-slate-600">{item.name} × {item.qty}</span><span className="font-medium text-slate-800">৳{item.price * item.qty}</span></div>)}</div><div className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3"><div className="min-w-0 flex-1"><div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Order progress</div><p className="text-sm text-slate-600">{isComplete ? 'Order completed successfully.' : order.orderStatus === 'Cancelled' ? 'This order was cancelled.' : order.orderStatus === 'Delivered' ? 'Package delivered. Please confirm receipt.' : order.orderStatus === 'Pending' ? 'Waiting for order processing.' : 'We are processing your order.'}</p></div><div className="relative h-20 w-20 shrink-0"><svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="10" /><circle cx="50" cy="50" r="42" fill="none" stroke={getProgressColor(progress, order.orderStatus === 'Cancelled')} strokeWidth="10" strokeLinecap="round" strokeDasharray={264} strokeDashoffset={264 - (264 * progress) / 100} className="transition-all duration-500" /></svg><div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-700">{progress}%</div></div></div></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><p className="text-base font-bold text-slate-800">Total: ৳{order.grandTotal}</p><div className="flex gap-2"><button type="button" onClick={() => setSelectedOrder(order)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">View receipt</button>{canReceive ? <button type="button" disabled={updatingOrderId === order._id} onClick={() => confirmReceipt(order._id)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">{updatingOrderId === order._id ? 'Updating…' : 'Receive'}</button> : <button type="button" onClick={() => reorder(order)} className="rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600">Order again</button>}</div></div></article>; })}</div>}
  </section>;
};

export default CustomerOrders;
