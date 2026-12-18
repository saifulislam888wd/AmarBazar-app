'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, TrendingUp } from 'lucide-react';
import { managementAPI } from '../../services/apiService';

const localDate = (date) => {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 10);
};
const money = (value) => `à§³${Number(value || 0).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export default function AdminSalesReport() {
  const today = localDate(new Date());
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await managementAPI.getFinancialReport({ from, to });
      setReport(data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Sales report could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  const dailySales = useMemo(() => {
    const totals = new Map();
    (report?.transactions || []).filter((entry) => entry.type === 'sale').forEach((entry) => totals.set(entry.date, (totals.get(entry.date) || 0) + Number(entry.amount || 0)));
    return [...totals.entries()].sort(([first], [second]) => first.localeCompare(second)).slice(-14);
  }, [report]);
  const max = Math.max(1, ...dailySales.map(([, total]) => total));

  const downloadCsv = () => {
    const transactions = report?.transactions || [];
    const header = ['date', 'type', 'reference', 'category', 'amount'];
    const content = [header, ...transactions.map((entry) => [entry.date, entry.type, entry.title, entry.category, entry.amount])]
      .map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `amarbazar-sales-report-${from}-to-${to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const summary = report?.summary || {};
  const cards = [
    ['Completed sales', money(summary.sales)],
    ['Completed orders', Number(summary.order_count || 0)],
    ['Cost of goods', money(summary.cost_of_goods)],
    ['Gross profit', summary.gross_profit === null ? 'Incomplete' : money(summary.gross_profit)],
    ['Operating expenses', money(summary.expenses)],
    ['Net profit', summary.net_profit === null ? 'Incomplete' : money(summary.net_profit)],
  ];

  return <section className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Dashboard &amp; Analytics</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Advanced Sales Report</h1><p className="mt-2 text-sm text-slate-500">Review completed sales and operating results for a selected period.</p></div><button type="button" onClick={downloadCsv} disabled={!report?.transactions?.length} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"><Download size={16} />Export CSV</button></header>
    <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"><label className="text-sm font-medium text-slate-700">From<input type="date" max={to} value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border px-3 py-2" /></label><label className="text-sm font-medium text-slate-700">To<input type="date" min={from} max={today} value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border px-3 py-2" /></label><button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh report</button></section>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {summary.unknown_cost_items > 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">Some completed product items do not have cost records. Profit totals are marked incomplete where the source cost is missing.</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? 'â€¦' : value}</p></article>)}</div>
    <section className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><TrendingUp size={18} className="text-orange-600" /><div><h2 className="font-bold text-slate-900">Daily sales trend</h2><p className="mt-1 text-xs text-slate-500">Up to the latest 14 dates in the returned transactions.</p></div></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading reportâ€¦</p> : dailySales.length ? <div className="mt-6 flex h-52 items-end gap-2">{dailySales.map(([date, total]) => <div key={date} className="group flex h-full min-w-0 flex-1 flex-col justify-end"><div title={`${date}: ${money(total)}`} className="w-full rounded-t-md bg-orange-500 transition hover:bg-orange-600" style={{ height: `${Math.max((total / max) * 100, 3)}%` }} /><span className="mt-2 truncate text-center text-[10px] text-slate-500">{date.slice(5)}</span></div>)}</div> : <p className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No completed sales in this period.</p>}</article>
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">Sales &amp; expense transactions</h2><p className="mt-1 text-xs text-slate-500">The report lists the latest 100 transactions in the chosen period.</p></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading transactionsâ€¦</p> : report?.transactions?.length ? <div className="max-h-[420px] overflow-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Type</th><th className="px-4 py-3 text-right">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{report.transactions.map((entry) => <tr key={entry.id}><td className="whitespace-nowrap px-4 py-3 text-slate-500">{entry.date}</td><td className="px-4 py-3 font-medium text-slate-800">{entry.title}</td><td className="px-4 py-3 capitalize text-slate-600">{entry.type}</td><td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{money(entry.amount)}</td></tr>)}</tbody></table></div> : <p className="p-8 text-center text-sm text-slate-500">No report transactions found.</p>}</article>
    </section>
  </section>;
}
