import { useEffect, useMemo, useState } from 'react';
import { Check, LoaderCircle, Trash2, UsersRound, X } from 'lucide-react';
import { managementAPI, orderAPI } from '../../../services/apiService';
import { getSocket } from '../../../services/socket';
import DeleteOrderConfirmModal from '../../../components/Admin/DeleteOrderConfirmModal';

const statusStyle = {
  New: 'bg-violet-100 text-violet-700',
  Pending: 'bg-slate-100 text-slate-700',
  Processing: 'bg-amber-100 text-amber-700',
  Completed: 'bg-emerald-100 text-emerald-700',
  Shipped: 'bg-blue-100 text-blue-700',
  Delivered: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-red-100 text-red-700',
};

const orderTabs = [
  { id: 'Pending', label: 'Pending' },
  { id: 'Processing', label: 'Processing' },
  { id: 'Delivered', label: 'Delivered' },
  { id: 'Completed', label: 'Received' },
];

const orderNumber = (order) => `#${String(order._id).slice(-6).toUpperCase()}`;
const orderStatusLabel = (status) => status === 'Completed' ? 'Received' : status;
const matchesTab = (order, tab) => order.orderStatus === tab;
const orderItemKey = (item, index) => `${item.product?._id || item.product_id || item.product || index}-${index}`;

export default function AdminOrders({ isActive = true }) {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('Pending');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [checkedProducts, setCheckedProducts] = useState(() => new Set());
  const [checkingProductKey, setCheckingProductKey] = useState('');
  const [showResponsibleStaff, setShowResponsibleStaff] = useState(false);
  const [responsibleStaff, setResponsibleStaff] = useState([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');

  useEffect(() => {
    setCheckedProducts(new Set());
    setCheckingProductKey('');
  }, [selectedOrder?._id]);

  useEffect(() => {
    if (!isActive) return undefined;
    let isCurrent = true;
    const refreshOrders = async (showLoading = false) => {
      if (showLoading && isCurrent) setIsLoading(true);
      try {
        const { data } = await orderAPI.getAllForAdmin();
        if (!isCurrent) return;
        const latestOrders = data || [];
        setOrders(latestOrders);
        setSelectedOrder((current) => {
          if (!current) return current;
          const latest = latestOrders.find((order) => order._id === current._id);
          return latest ? { ...current, ...latest } : current;
        });
        setError('');
      } catch (requestError) {
        if (isCurrent) setError(requestError.response?.data?.message || 'Unable to load orders.');
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    const socket = getSocket();
    const refreshAfterReconnect = () => refreshOrders(true);
    refreshOrders(true);
    socket.on('connect', refreshAfterReconnect);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !socket.connected) refreshOrders();
    }, 60000);
    return () => {
      isCurrent = false;
      window.clearInterval(refreshTimer);
      socket.off('connect', refreshAfterReconnect);
    };
  }, [isActive]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join-admin-notifications');
    const handleOrderUpdate = (payload) => {
      const updatedOrder = payload?.order || payload;
      if (!updatedOrder?._id) return;
      if (updatedOrder.orderType === 'challan') return;

      setOrders((current) => {
        const exists = current.some((order) => order._id === updatedOrder._id);
        return exists
          ? current.map((order) => order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order)
          : [updatedOrder, ...current];
      });
      setSelectedOrder((current) => current?._id === updatedOrder._id ? updatedOrder : current);
    };
    socket.on('order-created', handleOrderUpdate);
    socket.on('order-status-updated', handleOrderUpdate);
    return () => {
      socket.off('order-created', handleOrderUpdate);
      socket.off('order-status-updated', handleOrderUpdate);
    };
  }, []);

  const visibleOrders = useMemo(
    () => orders.filter((order) => matchesTab(order, activeTab)),
    [activeTab, orders],
  );

  const openResponsibleStaff = async () => {
    setShowResponsibleStaff(true);
    setIsLoadingStaff(true);
    setStaffError('');
    try {
      const { data } = await managementAPI.getEmployees('orders');
      const employees = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      setResponsibleStaff(employees);
    } catch (requestError) {
      setStaffError(requestError.response?.data?.message || 'দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারীর তালিকা লোড করা যায়নি।');
    } finally {
      setIsLoadingStaff(false);
    }
  };

  const openOrder = async (orderId) => {
    setError('');
    setIsDetailLoading(true);
    try {
      const { data } = await orderAPI.getById(orderId);
      setSelectedOrder(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load order details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const changeStatus = async (orderStatus) => {
    if (!selectedOrder) return;
    setError('');
    setUpdatingStatus(true);
    try {
      const { data } = await orderAPI.updateStatus(selectedOrder._id, { orderStatus });
      setSelectedOrder(data);
      setOrders((current) => current.map((order) => order._id === data._id ? { ...order, ...data } : order));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update the order status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const toggleProductChecked = async (item, index) => {
    const key = orderItemKey(item, index);
    if (checkedProducts.has(key) || checkingProductKey) return;
    setCheckingProductKey(key);
    await new Promise((resolve) => window.setTimeout(resolve, 250));
    setCheckedProducts((current) => new Set(current).add(key));
    setCheckingProductKey('');
  };

  const confirmDeleteOrder = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await orderAPI.deleteForAdmin(pendingDelete._id);
      setOrders((current) => current.filter((order) => order._id !== pendingDelete._id));
      setSelectedOrder((current) => current?._id === pendingDelete._id ? null : current);
      setPendingDelete(null);
    } catch (requestError) {
      setDeleteError(requestError.response?.data?.message || 'Unable to delete this order.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (selectedOrder) {
    const { user, shippingAddress, orderItems = [] } = selectedOrder;
    const allProductsChecked = orderItems.length > 0
      && orderItems.every((item, index) => checkedProducts.has(orderItemKey(item, index)));
    const canMoveToPending = selectedOrder.orderStatus === 'New';
    const canProcess = selectedOrder.orderStatus === 'Pending';
    const canDeliver = selectedOrder.orderStatus === 'Processing';
    const statusMessage = selectedOrder.orderStatus === 'Completed'
      ? 'This order has been received.'
      : selectedOrder.orderStatus === 'Delivered'
        ? 'The order has been delivered. Waiting for customer confirmation.'
        : selectedOrder.orderStatus === 'Processing'
          ? 'Order is being processed.'
          : selectedOrder.orderStatus === 'Pending'
            ? 'Review each product and check it before processing.'
            : 'Review this new order and move it to pending when ready.';

    return (
      <section className="mx-auto max-w-5xl">
        <button type="button" onClick={() => setSelectedOrder(null)} className="mb-5 text-sm font-semibold text-orange-600 hover:text-orange-700">
          ← Back to {activeTab.toLowerCase()} orders
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-500">Order details</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-800">{orderNumber(selectedOrder)}</h1>
            <p className="mt-1 text-sm text-slate-400">Placed {new Date(selectedOrder.createdAt).toLocaleString()}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusStyle[selectedOrder.orderStatus] || 'bg-slate-100 text-slate-700'}`}>
            {orderStatusLabel(selectedOrder.orderStatus)}
          </span>
        </div>
        {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-800">Customer</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-slate-400">Name</dt><dd className="font-medium text-slate-700">{user?.name || 'Unknown customer'}</dd></div>
              <div><dt className="text-slate-400">Email</dt><dd className="font-medium text-slate-700">{user?.email || '—'}</dd></div>
              <div><dt className="text-slate-400">Phone</dt><dd className="font-medium text-slate-700">{user?.phone || shippingAddress?.phone || '—'}</dd></div>
            </dl>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-800">Delivery address</h2>
            <p className="mt-4 text-sm leading-6 text-slate-700">{shippingAddress?.address || '—'}<br />{shippingAddress?.city || ''}<br />{shippingAddress?.phone || ''}</p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-slate-800">Products</h2>
            <span className="text-sm text-slate-500">{orderItems.reduce((total, item) => total + item.qty, 0)} items | {checkedProducts.size}/{orderItems.length} checked</span>
          </div>
          {canProcess && <p className="mt-1 text-xs text-slate-500">Review each product. A check mark appears after it is checked.</p>}
          <div className="mt-4 divide-y divide-slate-100">
            {orderItems.map((item, index) => {
              const key = orderItemKey(item, index);
              const isChecked = checkedProducts.has(key);
              const isChecking = checkingProductKey === key;
              return (
                <div key={key} className="flex items-center justify-between gap-4 py-3 text-sm">
                  {canProcess && (
                    isChecking ? (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center"><LoaderCircle size={18} className="animate-spin text-orange-500" /></span>
                    ) : isChecked ? (
                      <button type="button" onClick={() => setCheckedProducts((current) => { const next = new Set(current); next.delete(key); return next; })} aria-label={`Unmark ${item.name}`} className="flex h-6 w-6 shrink-0 items-center justify-center text-emerald-600">
                        <Check size={21} strokeWidth={3} />
                      </button>
                    ) : (
                      <button type="button" onClick={() => toggleProductChecked(item, index)} disabled={Boolean(checkingProductKey)} aria-label={`Mark ${item.name} checked`} className="flex h-6 w-6 shrink-0 items-center justify-center disabled:cursor-wait">
                        <span className="h-4 w-4 rounded border border-slate-300" />
                      </button>
                    )
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800">{item.name}</p>
                    <p className="mt-1 text-slate-500">৳{item.price} × {item.qty}</p>
                  </div>
                  <p className="shrink-0 font-semibold text-slate-800">৳{item.price * item.qty}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex justify-between border-t border-slate-100 pt-4 font-bold text-slate-800">
            <span>Total</span><span>৳{selectedOrder.grandTotal}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <div><h2 className="font-semibold text-slate-800">Order status</h2><p className="mt-1 text-sm text-slate-500">{statusMessage}</p></div>
          <div className="flex flex-wrap gap-3">
            {canMoveToPending && <button type="button" disabled={updatingStatus} onClick={() => changeStatus('Pending')} className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{updatingStatus ? 'Updating…' : 'Move to pending'}</button>}
            {canProcess && <button type="button" disabled={updatingStatus || !allProductsChecked} title={allProductsChecked ? 'All products checked' : 'Check each product before processing'} onClick={() => changeStatus('Processing')} className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">{updatingStatus ? 'Updating…' : 'Process order'}</button>}
            {canDeliver && <button type="button" disabled={updatingStatus} onClick={() => changeStatus('Delivered')} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{updatingStatus ? 'Updating…' : 'Deliver order'}</button>}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-800">Orders</h1><p className="mt-1 text-sm text-slate-500">Manage orders separately at every stage.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={openResponsibleStaff} className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100">
            <UsersRound size={17} /> দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারী
          </button>
          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">{visibleOrders.length} orders</span>
        </div>
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Order status tabs">
        {orderTabs.map((tab) => {
          const count = orders.filter((order) => matchesTab(order, tab.id)).length;
          const isActive = activeTab === tab.id;
          return <button key={tab.id} type="button" role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold ${isActive ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:border-slate-300'}`}>{tab.label}<span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${isActive ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>{count}</span></button>;
        })}
      </div>
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {isLoading ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">Loading orders…</div> : visibleOrders.length === 0 ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">No {activeTab.toLowerCase()} orders right now.</div> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">দায়িত্বে</th><th className="px-4 py-3">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {visibleOrders.map((order) => (
                <tr key={order._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3"><button type="button" onClick={() => openOrder(order._id)} disabled={isDetailLoading} className="font-medium text-orange-600 hover:underline disabled:opacity-60">{orderNumber(order)}</button><span className="mt-0.5 block text-xs text-slate-400">{new Date(order.createdAt).toLocaleDateString()}</span></td>
                  <td className="px-4 py-3 text-slate-700"><span className="block font-medium">{order.user?.name || 'Unknown customer'}</span><span className="text-xs text-slate-400">{order.user?.phone || order.shippingAddress?.phone}</span></td>
                  <td className="px-4 py-3 text-slate-600">{order.orderItems?.reduce((total, item) => total + item.qty, 0) || 0}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">৳{order.grandTotal}</td>
                  <td className="px-4 py-3"><span className={order.paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}>{order.paymentStatus}</span></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[order.orderStatus] || 'bg-slate-100 text-slate-700'}`}>{orderStatusLabel(order.orderStatus)}</span></td>
                  <td className="px-4 py-3 text-slate-700">{order.assignedEmployee?.name || <span className="text-slate-400">বরাদ্দ নেই</span>}</td>
                  <td className="px-4 py-3"><button type="button" onClick={() => { setDeleteError(''); setPendingDelete(order); }} aria-label={`Delete order ${orderNumber(order)}`} title="Delete order" className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50"><Trash2 size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pendingDelete && <DeleteOrderConfirmModal itemLabel="Order" isDeleting={isDeleting} error={deleteError} onCancel={() => { if (!isDeleting) { setPendingDelete(null); setDeleteError(''); } }} onConfirm={confirmDeleteOrder} />}
      {showResponsibleStaff && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowResponsibleStaff(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="responsible-order-staff-title" className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div><h2 id="responsible-order-staff-title" className="text-lg font-bold text-slate-800">দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারী</h2><p className="mt-1 text-sm text-slate-500">অর্ডার ম্যানেজমেন্টে দায়িত্বপ্রাপ্ত সকল কর্মকর্তা ও কর্মচারী</p></div>
              <button type="button" onClick={() => setShowResponsibleStaff(false)} aria-label="তালিকা বন্ধ করুন" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </header>
            <div className="max-h-[65vh] overflow-y-auto p-5">
              {isLoadingStaff ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> তালিকা লোড হচ্ছে…</div>
                : staffError ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{staffError}</p>
                  : responsibleStaff.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">অর্ডার ম্যানেজমেন্টে এখনো কোনো কর্মকর্তা বা কর্মচারী দায়িত্বে নেই।</p>
                    : <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3">নাম</th><th className="px-4 py-3">পদবি</th><th className="px-4 py-3">ইমেইল</th><th className="px-4 py-3">দায়িত্ব</th></tr></thead><tbody className="divide-y divide-slate-100">{responsibleStaff.map((employee) => <tr key={employee.id}><td className="px-4 py-3"><span className="font-semibold text-slate-800">{employee.name}</span>{employee.username && <span className="mt-0.5 block text-xs text-slate-500">{employee.username}</span>}</td><td className="px-4 py-3 text-slate-600">{employee.job_title || employee.employee_position?.title || '—'}</td><td className="px-4 py-3 text-slate-600">{employee.email || '—'}</td><td className="px-4 py-3"><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">অর্ডার ম্যানেজমেন্ট</span></td></tr>)}</tbody></table></div>}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
