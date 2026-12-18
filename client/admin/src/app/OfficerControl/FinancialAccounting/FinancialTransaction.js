'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { managementAPI } from '../../../services/apiService';

const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const money = (amount) => `৳${Number(amount || 0).toLocaleString('bn-BD', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const today = localDate(new Date());
const firstOfMonth = `${today.slice(0, 7)}-01`;
const initialForm = { title: '', category: '', amount: '', expense_date: today };

const FinancialTransaction = ({ isActive = true }) => {
  const [from, setFrom] = useState(firstOfMonth);
  const [to, setTo] = useState(today);
  const [report, setReport] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadReport = useCallback(async ({ silent = false } = {}) => {
    setError('');
    if (!silent) setIsLoading(true);
    try {
      const { data } = await managementAPI.getFinancialReport({ from, to });
      setReport(data.data);
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'আর্থিক হিসাব লোড করা যায়নি।');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    if (!isActive) return;
    loadReport();
  }, [isActive, loadReport]);

  useEffect(() => {
    if (!isActive) return undefined;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') loadReport({ silent: true });
    };
    const intervalId = window.setInterval(refreshWhenVisible, 30000);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [isActive, loadReport]);

  const handleExpenseSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSaving(true);
    try {
      await managementAPI.createFinancialExpense({
        ...form,
        amount: Number(form.amount),
      });
      setForm({ ...initialForm, expense_date: today });
      setNotice('খরচের তথ্য যোগ হয়েছে।');
      await loadReport();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'খরচের তথ্য সংরক্ষণ করা যায়নি।');
    } finally {
      setIsSaving(false);
    }
  };

  const removeExpense = async (expenseId) => {
    if (!window.confirm('এই খরচের তথ্যটি মুছে ফেলবেন?')) return;
    setError('');
    setNotice('');
    try {
      await managementAPI.deleteFinancialExpense(expenseId);
      setNotice('খরচের তথ্য মুছে ফেলা হয়েছে।');
      await loadReport();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'খরচের তথ্য মুছে ফেলা যায়নি।');
    }
  };

  const summary = report?.summary;
  const cards = [
    { label: 'সম্পন্ন বিক্রয়', value: money(summary?.sales), tone: 'bg-blue-50 text-blue-700', helper: `${summary?.order_count || 0} টি delivered/completed অর্ডার` },
    { label: 'পণ্যের ক্রয়মূল্য', value: money(summary?.cost_of_goods), tone: 'bg-amber-50 text-amber-700', helper: 'বিক্রি হওয়া পণ্যের মোট খরচ' },
    { label: 'মোট লাভ', value: summary?.gross_profit === null ? 'হিসাব অসম্পূর্ণ' : money(summary?.gross_profit), tone: 'bg-violet-50 text-violet-700', helper: 'বিক্রয় − পণ্যের ক্রয়মূল্য' },
    { label: 'অন্যান্য খরচ', value: money(summary?.expenses), tone: 'bg-rose-50 text-rose-700', helper: 'এই সময়ে যোগ করা ব্যবসার খরচ' },
    { label: 'নিট লাভ', value: summary?.net_profit === null ? 'হিসাব অসম্পূর্ণ' : money(summary?.net_profit), tone: 'bg-emerald-50 text-emerald-700', helper: 'বিক্রয় − পণ্যের খরচ − অন্যান্য খরচ' },
  ];

  return <section className="space-y-6">
    <header className="rounded-2xl bg-gradient-to-r from-slate-950 to-slate-800 p-6 text-white">
      <p className="text-xs font-bold uppercase tracking-widest text-orange-300">Business accounts</p>
      <h1 className="mt-2 text-2xl font-bold">লাভ-ক্ষতি ও আর্থিক হিসাব</h1>
      <p className="mt-1 text-sm text-slate-300">বিক্রয়, পণ্যের ক্রয়মূল্য এবং ব্যবসার অন্যান্য খরচ একসাথে দেখুন।</p>
      <p className="mt-1 text-xs text-slate-400">শুধু delivered/completed অর্ডার বিক্রয় হিসেবে গণনা হয়; পেমেন্ট সংগ্রহের অবস্থা আলাদাভাবে সংরক্ষিত হয় না।</p>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold text-slate-300">শুরুর তারিখ<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white" /></label>
        <label className="text-xs font-semibold text-slate-300">শেষ তারিখ<input type="date" value={to} min={from} max={today} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white" /></label>
        <button type="button" onClick={() => loadReport()} disabled={isLoading} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          {isLoading ? 'আপডেট হচ্ছে…' : 'হিসাব আপডেট করুন'}
        </button>
        {lastUpdated && <span className="text-xs text-slate-400">সর্বশেষ আপডেট: {lastUpdated.toLocaleTimeString('bn-BD')}</span>}
      </div>
    </header>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</div>}

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">{card.label}</p>
        <p className={`mt-2 text-2xl font-bold ${card.tone.split(' ')[1]}`}>{isLoading ? '…' : card.value}</p>
        <p className="mt-2 text-xs text-slate-500">{card.helper}</p>
      </article>)}
    </div>

    {summary && (summary.unknown_cost_items > 0 || summary.estimated_cost_items > 0) && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
      {summary.unknown_cost_items > 0 && <p>{summary.unknown_cost_items}টি বিক্রীত পণ্যের ক্রয়মূল্য পাওয়া যায়নি। সম্পূর্ণ লাভ-ক্ষতি দেখাতে পণ্যের ক্রয়মূল্য যোগ করুন।</p>}
      {summary.estimated_cost_items > 0 && <p>{summary.estimated_cost_items}টি পুরোনো অর্ডারের ক্রয়মূল্য বর্তমান পণ্যের ক্রয়মূল্য দিয়ে আনুমানিক হিসাব করা হয়েছে।</p>}
    </div>}

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-800">লেনদেনের তালিকা</h2><p className="mt-1 text-sm text-slate-500">নির্বাচিত সময়ের সর্বশেষ ১০০টি বিক্রয় ও খরচ</p></div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3">তারিখ</th><th className="px-4 py-3">বিবরণ</th><th className="px-4 py-3">ধরন</th><th className="px-4 py-3 text-right">পরিমাণ</th><th className="px-4 py-3">অ্যাকশন</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {report?.transactions.map((transaction) => <tr key={transaction.id}>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{transaction.date}</td>
                <td className="px-4 py-3"><p className="font-semibold text-slate-800">{transaction.title}</p><p className="text-xs text-slate-500">{transaction.category}</p></td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${transaction.type === 'sale' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{transaction.type === 'sale' ? 'বিক্রয়' : 'খরচ'}</span></td>
                <td className={`whitespace-nowrap px-4 py-3 text-right font-bold ${transaction.type === 'sale' ? 'text-emerald-700' : 'text-rose-700'}`}>{transaction.type === 'sale' ? '+' : '−'}{money(transaction.amount)}</td>
                <td className="px-4 py-3">{transaction.expense_id && <button type="button" onClick={() => removeExpense(transaction.expense_id)} className="text-xs font-semibold text-rose-600 hover:text-rose-800">মুছুন</button>}</td>
              </tr>)}
              {!isLoading && !report?.transactions.length && <tr><td colSpan="5" className="px-4 py-10 text-center text-slate-500">এই সময়ের কোনো লেনদেন নেই।</td></tr>}
            </tbody>
          </table>
        </div>
      </article>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-800">অন্যান্য খরচ যোগ করুন</h2>
        <p className="mt-1 text-sm leading-5 text-slate-500">ভাড়া, বেতন, পরিবহন বা ব্যবসার অন্যান্য খরচ লিখুন।</p>
        <form onSubmit={handleExpenseSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-slate-700">খরচের বিবরণ<input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="যেমন: দোকান ভাড়া" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>
          <label className="block text-sm font-medium text-slate-700">খরচের খাত<input required maxLength={60} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="যেমন: ভাড়া, বেতন, পরিবহন" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">টাকার পরিমাণ<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>
            <label className="block text-sm font-medium text-slate-700">তারিখ<input required type="date" max={today} value={form.expense_date} onChange={(event) => setForm({ ...form, expense_date: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" /></label>
          </div>
          <button type="submit" disabled={isSaving} className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">{isSaving ? 'সংরক্ষণ হচ্ছে…' : 'খরচ যোগ করুন'}</button>
        </form>
      </article>
    </div>
  </section>;
};

export default FinancialTransaction;
