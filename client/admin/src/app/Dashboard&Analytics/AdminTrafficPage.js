import { Activity, ArrowRight, BarChart3, Radio, Users } from 'lucide-react';

const quickLink = 'flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-700';

export default function AdminTrafficPage({ navigateTo }) {
  return (
    <section className="space-y-6">
      <header className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white sm:p-8">
        <div className="flex items-start gap-4">
          <span className="rounded-2xl border border-white/10 bg-white/10 p-3 text-orange-300"><Activity size={24} /></span>
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-300">Dashboard &amp; Analytics</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">Live Visitor &amp; Traffic</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Monitor current storefront visitors and traffic sources.</p></div>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center gap-3 text-amber-800"><Radio size={20} /><h2 className="font-bold">Live visitor tracking is not connected</h2></div>
          <p className="mt-3 text-sm leading-6 text-amber-900/80">This project does not currently collect visitor sessions or traffic-source events, so live visitor counts cannot be shown yet.</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 text-slate-700"><Users size={20} /><h2 className="font-bold">Visitor sessions</h2></div>
          <p className="mt-3 text-3xl font-bold text-slate-400">—</p>
          <p className="mt-1 text-sm text-slate-500">Waiting for a traffic analytics source</p>
        </article>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3"><BarChart3 className="text-orange-500" size={21} /><div><h2 className="font-bold text-slate-800">Available business reports</h2><p className="mt-1 text-sm text-slate-500">Sales and order totals are available from the store data.</p></div></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button type="button" className={quickLink} onClick={() => navigateTo('SalesReport')}><span>Advanced sales report</span><ArrowRight size={16} /></button>
          <button type="button" className={quickLink} onClick={() => navigateTo('AdminDashboard')}><span>Overview &amp; sales stats</span><ArrowRight size={16} /></button>
          <button type="button" className={quickLink} onClick={() => navigateTo('Order')}><span>Order management</span><ArrowRight size={16} /></button>
          <button type="button" className={quickLink} onClick={() => navigateTo('Product')}><span>Product management</span><ArrowRight size={16} /></button>
        </div>
      </article>
    </section>
  );
}
