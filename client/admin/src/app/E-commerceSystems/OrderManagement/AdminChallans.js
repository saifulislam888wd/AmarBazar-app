import { useEffect, useState, useRef, useCallback } from 'react';
import { Trash2 } from 'lucide-react';
import { orderAPI } from '../../../services/apiService';
import DeleteOrderConfirmModal from '../../../components/Admin/DeleteOrderConfirmModal';

const money = (amount) => `à§³${Number(amount || 0).toLocaleString()}`;
const challanNumber = (challan) => `CH-${challan._id.slice(-8).toUpperCase()}`;

const AdminChallans = ({ navigateTo }) => {
  const [challans, setChallans] = useState([]);
  const [error, setError] = useState('');
  const [printChallan, setPrintChallan] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(20); // à¦ªà§à¦°à¦¥à¦®à§‡ à§¨à§¦à¦Ÿà¦¿ à¦¦à§‡à¦–à¦¾à¦¬à§‡
  const [loading, setLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const observerRef = useRef(null);

  // à¦¸à¦¾à¦°à§à¦­à¦¾à¦° à¦¥à§‡à¦•à§‡ à¦¸à¦®à§à¦ªà§‚à¦°à§à¦£ à¦¡à§‡à¦Ÿà¦¾ à¦à¦•à¦¬à¦¾à¦°à¦‡ à¦²à§‹à¦¡ à¦•à¦°à¦¾
  useEffect(() => {
    const loadChallans = async () => {
      setLoading(true);
      try {
        const { data } = await orderAPI.getAllChallansForAdmin();
        setChallans(data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Failed to load challan list.');
      } finally {
        setLoading(false);
      }
    };
    loadChallans();
  }, []);

  useEffect(() => {
    if (!printChallan) return;
    const handleAfterPrint = () => setPrintChallan(null);
    window.addEventListener('afterprint', handleAfterPrint);
    window.print();
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, [printChallan]);

  // à¦¸à¦¾à¦°à§à¦š à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦¹à¦²à§‡ à¦†à¦¬à¦¾à¦° à§¨à§¦à¦Ÿà¦¿ à¦¥à§‡à¦•à§‡ à¦¶à§à¦°à§ à¦¹à¦¬à§‡
  useEffect(() => {
    setVisibleCount(20);
  }, [searchTerm]);

  const handlePrint = (challan) => {
    setPrintChallan(challan);
  };

  const confirmDeleteChallan = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await orderAPI.deleteForAdmin(pendingDelete._id);
      setChallans((current) => current.filter((challan) => challan._id !== pendingDelete._id));
      setPendingDelete(null);
    } catch (requestError) {
      setDeleteError(requestError.response?.data?.message || 'Unable to delete this challan.');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalChallansCount = challans.length;
  const totalSalesAmount = challans.reduce((acc, curr) => acc + (curr.grandTotal || 0), 0);

  const todayStr = new Date().toDateString();
  const todayChallans = challans.filter(challan => new Date(challan.createdAt).toDateString() === todayStr);
  const todayChallansCount = todayChallans.length;
  const todaySalesAmount = todayChallans.reduce((acc, curr) => acc + (curr.grandTotal || 0), 0);

  // à¦¸à¦¾à¦°à§à¦š à¦«à¦¿à¦²à§à¦Ÿà¦¾à¦°à¦¿à¦‚
  const filteredChallans = challans.filter((challan) => {
    const searchLower = searchTerm.trim().toLowerCase();
    if (!searchLower) return true;
    
    const cNumber = challanNumber(challan).toLowerCase();
    const customerName = (challan.challanInfo?.customerName || 'Walk-in customer').toLowerCase();
    const customerPhone = (challan.challanInfo?.customerPhone || '').toLowerCase();
    const grandTotalStr = String(challan.grandTotal || '').toLowerCase();
    
    const createdAtDate = new Date(challan.createdAt);
    let dayStr = '';
    let monthStr = '';
    let yearStr = '';
    let dateLocaleStr = '';
    let dateStringFull = '';

    if (!isNaN(createdAtDate.getTime())) {
      dayStr = String(createdAtDate.getDate()).toLowerCase();
      monthStr = String(createdAtDate.getMonth() + 1).toLowerCase();
      yearStr = String(createdAtDate.getFullYear()).toLowerCase();
      dateLocaleStr = createdAtDate.toLocaleDateString().toLowerCase();
      dateStringFull = createdAtDate.toString().toLowerCase();
    }

    const hasItemName = challan.orderItems?.some(item => 
      (item.name || '').toLowerCase().includes(searchLower)
    );

    return (
      cNumber.includes(searchLower) ||
      customerName.includes(searchLower) ||
      customerPhone.includes(searchLower) ||
      grandTotalStr.includes(searchLower) ||
      dayStr === searchLower ||
      monthStr === searchLower ||
      yearStr.includes(searchLower) ||
      dateLocaleStr.includes(searchLower) ||
      dateStringFull.includes(searchLower) ||
      hasItemName
    );
  });

  // à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨ à¦¦à§ƒà¦¶à§à¦¯à¦®à¦¾à¦¨ à¦†à¦‡à¦Ÿà§‡à¦®à¦—à§à¦²à§‹ à¦¸à§à¦²à¦¾à¦‡à¦¸ à¦•à¦°à§‡ à¦¨à§‡à¦“à§Ÿà¦¾
  const displayedChallans = filteredChallans.slice(0, visibleCount);

  // à¦¸à§à¦•à§à¦°à§‹à¦² à¦•à¦°à§‡ à¦¨à¦¿à¦šà§‡ à¦—à§‡à¦²à§‡ à¦†à¦°à¦“ à§¨à§¦à¦Ÿà¦¿ à¦¬à¦¾à§œà¦¿à§Ÿà§‡ à¦¦à§‡à¦“à§Ÿà¦¾
  const lastElementRef = useCallback((node) => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && visibleCount < filteredChallans.length) {
        setVisibleCount((prev) => prev + 20);
      }
    });
    if (node) observerRef.current.observe(node);
  }, [visibleCount, filteredChallans.length]);

  return <section className="space-y-6 relative pb-16">
    <style>{`@media print { body * { visibility: hidden !important; } #admin-challan-print, #admin-challan-print * { visibility: visible !important; } #admin-challan-print { display: block !important; position: absolute; inset: 0; width: 100%; padding: 24px; } }`}</style>
    
    <div className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 -mx-6 px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Challan List</h1>
        <p className="mt-0.5 text-sm text-slate-500">View and print all generated challans individually.</p>
      </div>
      <button type="button" onClick={() => navigateTo('admin-create-challan')} className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-orange-600 transition-all">+ Add Challan</button>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Challans</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-800">{totalChallansCount}</h3>
        <p className="mt-1 text-xs text-slate-500">All time generated</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Sales</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-800">{money(totalSalesAmount)}</h3>
        <p className="mt-1 text-xs text-slate-500">Total revenue amount</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Today's Challans</p>
        <h3 className="mt-2 text-2xl font-bold text-orange-600">{todayChallansCount}</h3>
        <p className="mt-1 text-xs text-slate-500">Created today</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Today's Sales</p>
        <h3 className="mt-2 text-2xl font-bold text-orange-600">{money(todaySalesAmount)}</h3>
        <p className="mt-1 text-xs text-slate-500">Revenue generated today</p>
      </div>
    </div>
    
    <div className="flex items-center gap-3">
      <div className="relative flex-1">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        </span>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by challan no, customer name, phone, item, price, day, month or year..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
        />
      </div>
    </div>

    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">SL</th>
            <th className="px-4 py-3">Challan No</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Items</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {displayedChallans.map((challan, index) => {
            const isLastItem = index === displayedChallans.length - 1;
            return (
              <tr key={challan._id} ref={isLastItem ? lastElementRef : null}>
                <td className="px-4 py-3 font-medium text-slate-500">{index + 1}</td>
                <td className="px-4 py-3 font-semibold text-slate-800">{challanNumber(challan)}</td>
                <td className="px-4 py-3">
                  <span className="block font-medium">{challan.challanInfo?.customerName || 'Walk-in customer'}</span>
                  <span className="text-xs text-slate-400">{challan.challanInfo?.customerPhone || 'â€”'}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{challan.orderItems?.reduce((total, item) => total + item.qty, 0) || 0}</td>
                <td className="px-4 py-3 font-semibold">{money(challan.grandTotal)}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(challan.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handlePrint(challan)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" title="Print">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2m-4 0v4H8v-4m4-8h.01M6 14h12"/></svg>
                  </button>
                  <button type="button" onClick={() => { setDeleteError(''); setPendingDelete(challan); }} aria-label={`Delete challan ${challanNumber(challan)}`} title="Delete challan" className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {!filteredChallans.length && !loading && (
            <tr>
              <td colSpan="7" className="px-4 py-10 text-center text-slate-400">No challans found.</td>
            </tr>
          )}
        </tbody>
      </table>
      {loading && <div className="py-4 text-center text-sm text-slate-500">Loading challans...</div>}
    </div>

    {pendingDelete && <DeleteOrderConfirmModal itemLabel="Challan" isDeleting={isDeleting} error={deleteError} onCancel={() => { if (!isDeleting) { setPendingDelete(null); setDeleteError(''); } }} onConfirm={confirmDeleteChallan} />}

    {printChallan && (
      <section id="admin-challan-print" className="hidden print:block">
        <div className="flex justify-between border-b-2 border-slate-900 pb-4">
          <div>
            <h1 className="text-2xl font-bold">AmarBazar</h1>
            <p className="text-sm">Sales Challan</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-bold">{challanNumber(printChallan)}</p>
            <p>{new Date(printChallan.createdAt).toLocaleString()}</p>
          </div>
        </div>
        <div className="my-5 text-sm">
          <p className="font-bold">Customer: {printChallan.challanInfo?.customerName || 'Walk-in customer'}</p>
          <p>{printChallan.challanInfo?.customerPhone}</p>
          <p>{printChallan.challanInfo?.customerAddress}</p>
        </div>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-slate-900 text-left">
              <th className="py-2">Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {printChallan.orderItems?.map((item, index) => (
              <tr key={index} className="border-b border-slate-200">
                <td className="py-2">{item.name}</td>
                <td>{money(item.price)}</td>
                <td>{item.qty}</td>
                <td className="text-right">{money(item.price * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-5 w-56 space-y-1 border-t border-slate-900 pt-2 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{money(printChallan.subtotal)}</span></p>
          <p className="flex justify-between"><span>Delivery</span><span>{money(printChallan.deliveryCharge)}</span></p>
          <p className="flex justify-between text-base font-bold"><span>Grand Total</span><span>{money(printChallan.grandTotal)}</span></p>
        </div>
      </section>
    )}
  </section>;
};

export default AdminChallans;
