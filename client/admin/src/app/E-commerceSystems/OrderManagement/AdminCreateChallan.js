import { useEffect, useMemo, useState } from 'react';
import { orderAPI, productAPI } from '../../../services/apiService';

const emptyCustomer = { customerName: '', customerPhone: '', customerAddress: '', customerCity: '', note: '' };
const money = (amount) => `৳${Number(amount || 0).toLocaleString()}`;

const AdminCreateChallan = ({ navigateTo }) => {
  const [products, setProducts] = useState([]);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [items, setItems] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdChallan, setCreatedChallan] = useState(null);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const { data } = await productAPI.getAllForAdmin();
        setProducts(data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'পণ্যের তালিকা লোড করা যায়নি।');
      }
    };
    const timer = window.setTimeout(loadProducts, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const subtotal = useMemo(() => items.reduce((total, item) => total + item.price * item.qty, 0), [items]);
  const grandTotal = subtotal + Number(deliveryCharge || 0);

  const addProduct = () => {
    const product = products.find((item) => item._id === selectedProductId);
    if (!product) return;
    setItems((current) => {
      const existing = current.find((item) => item.product === product._id);
      if (existing) return current.map((item) => item.product === product._id ? { ...item, qty: Math.min(item.qty + 1, product.stock) } : item);
      return [...current, { product: product._id, name: product.name, price: Number(product.price), qty: 1, stock: Number(product.stock || 0) }];
    });
    setSelectedProductId('');
  };

  const createChallan = async (event) => {
    event.preventDefault();
    setError('');
    if (!items.length) return setError('চালান তৈরির জন্য কমপক্ষে একটি পণ্য যোগ করুন।');
    setIsSaving(true);
    try {
      const { data } = await orderAPI.createChallan({
        orderItems: items.map(({ product, name, price, qty }) => ({ product, name, price, qty })),
        challanInfo: customer,
        paymentMethod,
        subtotal,
        deliveryCharge: Number(deliveryCharge || 0),
        grandTotal,
      });
      setCreatedChallan(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'চালান তৈরি করা যায়নি।');
    } finally {
      setIsSaving(false);
    }
  };

  const challanNumber = createdChallan?._id ? `CH-${createdChallan._id.slice(-8).toUpperCase()}` : '';

  return <section className="space-y-6"><style>{`@media print { body * { visibility: hidden !important; } #new-challan-receipt, #new-challan-receipt * { visibility: visible !important; } #new-challan-receipt { position: absolute; inset: 0; width: 100%; padding: 24px; } }`}</style><div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-800">নতুন চালান তৈরি</h1><p className="mt-1 text-sm text-slate-500">গ্রাহক ও পণ্যের তথ্য দিয়ে নতুন বিক্রয় চালান তৈরি করুন।</p></div><button type="button" onClick={() => navigateTo('admin-challans')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">চালান তালিকা</button></div>{error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}<form onSubmit={createChallan} className="grid gap-6 xl:grid-cols-[1fr_1.1fr]"><div className="rounded-2xl border border-slate-200 p-5"><h2 className="font-semibold text-slate-800">গ্রাহকের তথ্য</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{[['customerName', 'নাম'], ['customerPhone', 'মোবাইল নম্বর'], ['customerCity', 'জেলা/শহর']].map(([field, label]) => <label key={field}><span className="mb-1 block text-xs font-medium text-slate-600">{label}</span><input value={customer[field]} onChange={(event) => setCustomer((current) => ({ ...current, [field]: event.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500" /></label>)}<label className="sm:col-span-2"><span className="mb-1 block text-xs font-medium text-slate-600">ঠিকানা</span><textarea value={customer.customerAddress} onChange={(event) => setCustomer((current) => ({ ...current, customerAddress: event.target.value }))} rows="2" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500" /></label><label className="sm:col-span-2"><span className="mb-1 block text-xs font-medium text-slate-600">নোট</span><input value={customer.note} onChange={(event) => setCustomer((current) => ({ ...current, note: event.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500" /></label></div></div><div className="rounded-2xl border border-slate-200 p-5"><h2 className="font-semibold text-slate-800">পণ্য যোগ করুন</h2><div className="mt-4 flex gap-2"><select value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"><option value="">পণ্য নির্বাচন করুন</option>{products.filter((product) => product.stock > 0).map((product) => <option key={product._id} value={product._id}>{product.name} — {money(product.price)} (স্টক {product.stock})</option>)}</select><button type="button" onClick={addProduct} disabled={!selectedProductId} className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">যোগ করুন</button></div><div className="mt-4 divide-y divide-slate-100">{items.length ? items.map((item) => <div key={item.product} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{item.name}</p><p className="text-xs text-slate-500">{money(item.price)} × {item.qty}</p></div><input type="number" min="1" max={item.stock} value={item.qty} onChange={(event) => setItems((current) => current.map((entry) => entry.product === item.product ? { ...entry, qty: Math.max(1, Math.min(Number(event.target.value) || 1, entry.stock)) } : entry))} className="w-16 rounded border border-slate-300 px-2 py-1.5 text-sm" /><span className="w-20 text-right text-sm font-semibold">{money(item.price * item.qty)}</span><button type="button" onClick={() => setItems((current) => current.filter((entry) => entry.product !== item.product))} className="text-sm font-semibold text-red-600">বাদ</button></div>) : <p className="py-6 text-center text-sm text-slate-400">এখনো কোনো পণ্য যোগ করা হয়নি।</p>}</div><div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2"><label><span className="mb-1 block text-xs font-medium text-slate-600">ডেলিভারি চার্জ</span><input type="number" min="0" value={deliveryCharge} onChange={(event) => setDeliveryCharge(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label><span className="mb-1 block text-xs font-medium text-slate-600">পেমেন্ট</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option>COD</option><option>Cash</option><option>bKash</option><option>Bank</option></select></label></div><div className="mt-4 flex justify-between border-t border-slate-200 pt-4 text-base font-bold text-slate-800"><span>সর্বমোট</span><span>{money(grandTotal)}</span></div><button type="submit" disabled={isSaving || !items.length} className="mt-4 w-full rounded-lg bg-orange-500 px-4 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">{isSaving ? 'তৈরি হচ্ছে…' : 'চালান তৈরি করুন'}</button></div></form>{createdChallan && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4"><div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"><div id="new-challan-receipt" className="p-6"><div className="flex justify-between border-b-2 border-slate-900 pb-4"><div><h2 className="text-xl font-bold">AmarBazar</h2><p className="text-sm text-slate-500">বিক্রয় চালান</p></div><div className="text-right text-sm"><p className="font-bold">{challanNumber}</p><p>{new Date(createdChallan.createdAt).toLocaleString()}</p></div></div><div className="my-4 text-sm"><p className="font-semibold">গ্রাহক: {createdChallan.challanInfo?.customerName || 'Walk-in customer'}</p><p>{createdChallan.challanInfo?.customerPhone}</p><p>{createdChallan.challanInfo?.customerAddress}</p></div><div className="border-y border-slate-200 py-3 text-sm">{createdChallan.orderItems?.map((item, index) => <div key={index} className="flex justify-between py-1"><span>{item.name} × {item.qty}</span><span>{money(item.price * item.qty)}</span></div>)}</div><div className="mt-3 space-y-1 text-right text-sm"><p>সাবটোটাল: {money(createdChallan.subtotal)}</p><p>ডেলিভারি: {money(createdChallan.deliveryCharge)}</p><p className="text-base font-bold">সর্বমোট: {money(createdChallan.grandTotal)}</p></div></div><div className="flex gap-3 border-t border-slate-200 p-4"><button type="button" onClick={() => window.print()} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">প্রিন্ট</button><button type="button" onClick={() => navigateTo('admin-challans')} className="flex-1 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white">ওকে</button></div></div></div>}</section>;
};

export default AdminCreateChallan;
