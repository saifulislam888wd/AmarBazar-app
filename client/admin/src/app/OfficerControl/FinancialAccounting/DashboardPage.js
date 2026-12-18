'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Banknote, CircleDollarSign, FileText, HandCoins, Landmark, Receipt } from 'lucide-react';
import { managementAPI } from '../../../services/apiService';
import { errText, monthStart, money, Notice, records, Stat, today } from './FinanceShared';

export default function DashboardPage({ navigateTo }) {
  const [summary, setSummary] = useState(null);
  const [payoutCount, setPayoutCount] = useState(0);
  const [gatewayCount, setGatewayCount] = useState(0);
  const [taxCount, setTaxCount] = useState(0);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [countsLoading, setCountsLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    managementAPI.getFinancialReport({ from: monthStart, to: today, summary_only: 1 })
      .then((report) => setSummary(report.data.data?.summary || {}))
      .catch((requestError) => setError(errText(requestError)))
      .finally(() => setSummaryLoading(false));
    Promise.all([managementAPI.getPayouts(), managementAPI.getPaymentGateways(), managementAPI.getFinancialTaxRules()])
      .then(([payouts, gateways, taxes]) => { setPayoutCount(records(payouts).length); setGatewayCount(records(gateways).length); setTaxCount(records(taxes).length); })
      .catch((requestError) => setError(errText(requestError)))
      .finally(() => setCountsLoading(false));
  }, []);
  const cards = [
    ['Transactions', 'Transactions ledger', 'Review sales and expenses for a selected period.', Receipt, summary?.order_count || 0],
    ['PaymentGateways', 'Payment gateways', 'Maintain gateway records and secure credentials.', Landmark, gatewayCount],
    ['TaxSettings', 'Tax rules', 'Manage tax rates and jurisdictions.', FileText, taxCount],
    ['ExpenseManager', 'Expenses', 'Record and review business operating expenses.', CircleDollarSign, money(summary?.expenses)],
    ['Payouts', 'Payouts', 'Maintain staff and vendor payout records.', HandCoins, payoutCount],
  ];
  return <section className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Finance & Accounts</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Financial Accounting</h1><p className="mt-2 text-sm text-slate-500">Track sales, costs, expenses, payment methods, tax rules, and payouts.</p></header>
    {error && <Notice error>{error}</Notice>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="Sales this month" value={summaryLoading ? '…' : money(summary?.sales)} icon={Receipt} /><Stat title="Cost of goods" value={summaryLoading ? '…' : summary?.unknown_cost_items ? 'Open transactions' : money(summary?.cost_of_goods)} icon={Banknote} /><Stat title="Operating expenses" value={summaryLoading ? '…' : money(summary?.expenses)} icon={CircleDollarSign} /><Stat title="Net profit" value={summaryLoading ? '…' : summary?.unknown_cost_items ? 'Open transactions' : money(summary?.net_profit)} icon={HandCoins} /></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([id, title, detail, Icon, count]) => <button key={id} type="button" onClick={() => navigateTo(id)} className="rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"><div className="flex items-start justify-between"><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><Icon size={20} /></span><span className="text-sm font-bold text-slate-700">{countsLoading ? '…' : count}</span></div><h2 className="mt-4 font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{detail}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">Open page <ArrowRight size={14} /></span></button>)}</div>
  </section>;
}
