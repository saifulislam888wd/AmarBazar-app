'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, BadgePercent, Link2, Mail, Megaphone, Package, Pencil, Search, Send, Trash2, Unlink, Users } from 'lucide-react';
import { campaignBannerAPI, giftAPI, gmailMarketingAPI, managementAPI, marketingAPI, productAPI } from '../../services/apiService';

const rows = (response) => response?.data?.data || [];
const errorText = (error) => error.response?.data?.message || 'The request could not be completed.';
const emptyCoupon = () => ({ code: '', discount_type: 'percentage', discount_value: '', minimum_order: 0, usage_limit: '', starts_at: '', ends_at: '', is_active: true });
const emptySale = () => ({ title: '', discount_label: '', product_ids: [], starts_at: '', ends_at: '', is_active: true });
const emptyMessage = () => ({ channel: 'email', title: '', subject: '', content: '', status: 'draft' });
const emptyAffiliate = () => ({ name: '', email: '', code: '', commission_rate: 5, is_active: true });

const localInputDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export function AdminMarketingDashboard({ navigateTo }) {
  const [summary, setSummary] = useState({ coupons: 0, sales: 0, messages: 0, affiliates: 0, banners: 0, gifts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      marketingAPI.getCoupons(), marketingAPI.getFlashSales(), marketingAPI.getMessages(),
      marketingAPI.getAffiliates(), campaignBannerAPI.getAllForAdmin(), giftAPI.getAllForAdmin(),
    ]).then(([coupons, sales, messages, affiliates, banners, gifts]) => setSummary({
      coupons: rows(coupons).length,
      sales: rows(sales).length,
      messages: rows(messages).length,
      affiliates: rows(affiliates).length,
      banners: banners.data?.data?.length || 0,
      gifts: gifts.data?.length || 0,
    })).catch((requestError) => setError(errorText(requestError))).finally(() => setLoading(false));
  }, []);

  const cards = [
    ['Coupons', 'Coupons & discounts', 'Create discount codes and minimum-order offers.', BadgePercent, summary.coupons],
    ['FlashSales', 'Flash sales', 'Choose products and set a promotional sale period.', Activity, summary.sales],
    ['EmailSMS', 'Email & SMS', 'Connect Gmail and send messages to selected customers.', Mail, summary.messages],
    ['AffiliateProgram', 'Affiliate partners', 'Manage partner codes and commission rates.', Users, summary.affiliates],
    ['AdminHeroSlides', 'Customer entry banners', 'Create the home-page popup banner and product link.', Megaphone, summary.banners],
    ['AdminGifts', 'Gift offers', 'Manage the gift offers shown to customers.', Package, summary.gifts],
  ];

  return <section className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Growth workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Marketing & Promotions</h1><p className="mt-2 text-sm text-slate-500">Manage offers, campaign banners, customer messages, and partner referrals.</p></header>
    {error && <Notice tone="error">{error}</Notice>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([id, title, description, Icon, count]) => <button key={id} type="button" onClick={() => navigateTo(id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"><div className="flex items-start justify-between"><span className="rounded-xl bg-orange-50 p-2.5 text-orange-700"><Icon size={20} /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{loading ? '…' : count}</span></div><h2 className="mt-4 font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-orange-700">Open page <ArrowRight size={14} /></span></button>)}</div>
  </section>;
}

export function MarketingListPage({ page, navigateTo }) {
  if (page === 'Coupons') return <CouponPage />;
  if (page === 'FlashSales') return <FlashSalesPage />;
  if (page === 'EmailSMS') return <MessagePage />;
  if (page === 'AffiliateProgram') return <AffiliatePage />;
  return <AdminMarketingDashboard navigateTo={navigateTo} />;
}

function CouponPage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(emptyCoupon()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(rows(await marketingAPI.getCoupons())); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(emptyCoupon()); setEditId(null); setError(''); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, code: form.code.trim().toUpperCase(), discount_value: Number(form.discount_value), minimum_order: Number(form.minimum_order || 0), usage_limit: form.usage_limit ? Number(form.usage_limit) : null, starts_at: form.starts_at || null, ends_at: form.ends_at || null }; if (editId) await marketingAPI.updateCoupon(editId, payload); else await marketingAPI.createCoupon(payload); setNotice(editId ? 'Coupon updated.' : 'Coupon created.'); reset(); await load(); } catch (e) { setError(e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : errorText(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete coupon ${item.code}?`)) return; try { await marketingAPI.deleteCoupon(item.id); await load(); } catch (e) { setError(errorText(e)); } };
  return <Workspace title="Coupons & Discounts" subtitle="Create and maintain coupon codes, discount values, minimum orders, and validity dates.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
      <Field label="Coupon code"><input required maxLength={40} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputClass} placeholder="WELCOME10" /></Field>
      <Field label="Discount type"><select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className={inputClass}><option value="percentage">Percentage</option><option value="fixed">Fixed amount (BDT)</option></select></Field>
      <Field label="Discount value"><input required type="number" min="0.01" step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className={inputClass} /></Field>
      <Field label="Minimum order (BDT)"><input type="number" min="0" step="0.01" value={form.minimum_order} onChange={(e) => setForm({ ...form, minimum_order: e.target.value })} className={inputClass} /></Field>
      <Field label="Usage limit"><input type="number" min="1" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} className={inputClass} placeholder="Unlimited" /></Field>
      <Field label="Starts at"><input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className={inputClass} /></Field>
      <Field label="Ends at"><input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className={inputClass} /></Field>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label>
      <div className="flex gap-2 sm:col-span-2 xl:col-span-4"><button disabled={busy} className={primaryButton}>{editId ? 'Save changes' : 'Create coupon'}</button>{editId && <button type="button" onClick={reset} className={secondaryButton}>Cancel</button>}</div>
    </form>
    {notice && <Notice>{notice}</Notice>}{error && <Notice tone="error">{error}</Notice>}
    <ListShell title="Coupon list" loading={loading} empty="No coupons created yet.">{items.map((item) => <ListRow key={item.id} title={item.code} detail={`${item.discount_type === 'percentage' ? `${item.discount_value}%` : `৳${item.discount_value}`} discount · Minimum ৳${item.minimum_order}`} status={item.is_active ? 'Active' : 'Inactive'} onEdit={() => { setEditId(item.id); setForm({ ...emptyCoupon(), ...item, starts_at: localInputDate(item.starts_at), ends_at: localInputDate(item.ends_at), usage_limit: item.usage_limit ?? '' }); }} onDelete={() => remove(item)} />)}</ListShell>
    <p className="text-xs leading-5 text-slate-500">Coupon records are managed here. Automatic coupon application at checkout is not connected yet.</p>
  </Workspace>;
}

function FlashSalesPage() {
  const [items, setItems] = useState([]); const [products, setProducts] = useState([]); const [form, setForm] = useState(emptySale()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { const [sales, catalog] = await Promise.all([marketingAPI.getFlashSales(), productAPI.getAllForAdmin()]); setItems(rows(sales)); setProducts(catalog.data || []); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(emptySale()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, starts_at: form.starts_at || null, ends_at: form.ends_at || null }; if (editId) await marketingAPI.updateFlashSale(editId, payload); else await marketingAPI.createFlashSale(payload); setNotice('Flash sale saved.'); reset(); await load(); } catch (e) { setError(e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : errorText(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete flash sale “${item.title}”?`)) return; try { await marketingAPI.deleteFlashSale(item.id); await load(); } catch (e) { setError(errorText(e)); } };
  return <Workspace title="Flash Sales & Campaigns" subtitle="Select products, add a promotion label, and set campaign dates.">
    <form onSubmit={save} className="space-y-4 rounded-2xl border bg-white p-5">
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Campaign name"><input required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} /></Field><Field label="Discount label"><input required maxLength={120} value={form.discount_label} onChange={(e) => setForm({ ...form, discount_label: e.target.value })} className={inputClass} placeholder="Flash deal · 20% off" /></Field><Field label="Starts at"><input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className={inputClass} /></Field><Field label="Ends at"><input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className={inputClass} /></Field></div>
      <div><p className="mb-2 text-sm font-medium text-slate-700">Products in this campaign *</p><div className="max-h-56 overflow-y-auto rounded-xl border p-3">{products.length ? <div className="grid gap-2 sm:grid-cols-2">{products.map((product) => { const id = String(product.id || product._id); return <label key={id} className="flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-slate-50"><input type="checkbox" checked={form.product_ids.includes(id)} onChange={(e) => setForm({ ...form, product_ids: e.target.checked ? [...form.product_ids, id] : form.product_ids.filter((selected) => selected !== id) })} /><span className="truncate">{product.name}</span></label>; })}</div> : <p className="text-sm text-slate-500">No products available.</p>}</div></div>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label>
      {error && <Notice tone="error">{error}</Notice>}{notice && <Notice>{notice}</Notice>}
      <div className="flex gap-2"><button disabled={busy || products.length === 0} className={primaryButton}>{editId ? 'Save campaign' : 'Create flash sale'}</button>{editId && <button type="button" onClick={reset} className={secondaryButton}>Cancel</button>}</div>
    </form>
    <ListShell title="Flash sale list" loading={loading} empty="No flash sales created yet.">{items.map((item) => <ListRow key={item.id} title={item.title} detail={`${item.discount_label} · ${(item.product_ids || []).length} products`} status={item.is_active ? 'Active' : 'Inactive'} onEdit={() => { setEditId(item.id); setForm({ ...emptySale(), ...item, product_ids: (item.product_ids || []).map(String), starts_at: localInputDate(item.starts_at), ends_at: localInputDate(item.ends_at) }); }} onDelete={() => remove(item)} />)}</ListShell>
    <p className="text-xs leading-5 text-slate-500">Campaign dates and product selections are saved. Product prices are not changed automatically by this campaign record.</p>
  </Workspace>;
}

function MessagePage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(emptyMessage()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(rows(await marketingAPI.getMessages())); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(emptyMessage()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { if (editId) await marketingAPI.updateMessage(editId, form); else await marketingAPI.createMessage(form); setNotice('Message draft saved.'); reset(); await load(); } catch (e) { setError(e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : errorText(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete message draft “${item.title}”?`)) return; try { await marketingAPI.deleteMessage(item.id); await load(); } catch (e) { setError(errorText(e)); } };
  return <Workspace title="Email & SMS" subtitle="Connect Gmail, choose recipients, and send customer emails. SMS messages can still be saved as drafts.">
    <GmailBroadcastComposer />
    <details className="rounded-2xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold text-slate-800">Saved message drafts</summary>
      <div className="mt-4 space-y-4">
        <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"><Field label="Channel"><select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className={inputClass}><option value="email">Email</option><option value="sms">SMS</option></select></Field><Field label="Draft title"><input required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} /></Field>{form.channel === 'email' && <Field label="Email subject"><input maxLength={200} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass} /></Field>}<Field label="Message content"><textarea required maxLength={10000} rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className={inputClass} /></Field>{error && <div className="sm:col-span-2"><Notice tone="error">{error}</Notice></div>}{notice && <div className="sm:col-span-2"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2"><button disabled={busy} className={primaryButton}>{editId ? 'Save draft' : 'Save message draft'}</button>{editId && <button type="button" onClick={reset} className={secondaryButton}>Cancel</button>}</div></form>
        <ListShell title="Message drafts" loading={loading} empty="No message drafts yet.">{items.map((item) => <ListRow key={item.id} title={item.title} detail={`${item.channel.toUpperCase()}${item.subject ? ` · ${item.subject}` : ''}`} status="Draft" onEdit={() => { setEditId(item.id); setForm({ ...emptyMessage(), ...item }); }} onDelete={() => remove(item)} />)}</ListShell>
      </div>
    </details>
  </Workspace>;
}

function GmailBroadcastComposer() {
  const [gmail, setGmail] = useState({ configured: false, connected: false, email: null });
  const [customers, setCustomers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasMarketingConsent, setHasMarketingConsent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadStatus = useCallback(async () => {
    const response = await gmailMarketingAPI.getStatus();
    setGmail(response.data);
  }, []);

  useEffect(() => {
    loadStatus().catch((requestError) => setError(errorText(requestError))).finally(() => setLoading(false));
  }, [loadStatus]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setCustomersLoading(true);
      try {
        const response = await managementAPI.getCustomers({ page, search, per_page: 50 });
        if (!active) return;
        setCustomers(response.data.data || []);
        setLastPage(response.data.last_page || 1);
      } catch (requestError) {
        if (active) setError(errorText(requestError));
      } finally {
        if (active) setCustomersLoading(false);
      }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [page, search]);

  const connect = async () => {
    setError(''); setNotice('');
    const popup = window.open('about:blank', 'gmail-oauth', 'popup,width=560,height=720');
    if (!popup) {
      setError('Allow pop-ups for this site to connect Gmail.');
      return;
    }

    try {
      const response = await gmailMarketingAPI.connect();
      popup.location.href = response.data.url;
      let checks = 0;
      const timer = window.setInterval(async () => {
        checks += 1;
        try {
          const status = await gmailMarketingAPI.getStatus();
          if (status.data.connected) {
            setGmail(status.data);
            setNotice(`Connected to ${status.data.email}.`);
            popup.close();
            window.clearInterval(timer);
          } else if (popup.closed || checks >= 90) {
            window.clearInterval(timer);
            if (popup.closed) await loadStatus();
          }
        } catch (requestError) {
          setError(errorText(requestError));
          window.clearInterval(timer);
        }
      }, 2000);
    } catch (requestError) {
      popup.close();
      setError(errorText(requestError));
    }
  };

  const disconnect = async () => {
    if (!window.confirm(`Disconnect Gmail account ${gmail.email}?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await gmailMarketingAPI.disconnect();
      setGmail((current) => ({ ...current, connected: false, email: null }));
      setNotice('Gmail disconnected.');
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy(false);
    }
  };

  const toggleCustomer = (customerId, checked) => {
    setSelectedIds((current) => {
      if (!checked) return current.filter((id) => id !== String(customerId));
      if (current.length >= 50) {
        setError('You can send to up to 50 customers at a time.');
        return current;
      }
      return current.includes(String(customerId)) ? current : [...current, String(customerId)];
    });
  };

  const togglePage = (checked) => {
    const pageIds = customers.filter((customer) => customer.email).map((customer) => String(customer.id));
    if (!checked) {
      setSelectedIds((current) => current.filter((id) => !pageIds.includes(id)));
      return;
    }
    const newIds = pageIds.filter((id) => !selectedIds.includes(id));
    if (selectedIds.length + newIds.length > 50) {
      setError('You can send to up to 50 customers at a time.');
      return;
    }
    setSelectedIds((current) => [...new Set([...current, ...newIds])]);
  };

  const send = async (event) => {
    event.preventDefault();
    if (!selectedIds.length || !hasMarketingConsent) return;
    if (!window.confirm(`Send this email as separate messages to ${selectedIds.length} selected customer(s)?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await gmailMarketingAPI.send({
        customer_ids: selectedIds.map(Number),
        subject,
        message,
        marketing_consent_confirmed: true,
      });
      setNotice(`Email sent to ${response.data.sent} customer(s).`);
      setSelectedIds([]);
      setHasMarketingConsent(false);
    } catch (requestError) {
      const result = requestError.response?.data;
      if (typeof result?.sent === 'number') {
        setNotice(result.sent ? `Email sent to ${result.sent} customer(s) before delivery stopped.` : '');
        setError(`${result.message || 'Email delivery stopped.'}${result.failed ? ` Failed recipient: ${result.failed}.` : ''}`);
        const sentIds = new Set((result.sent_customer_ids || []).map(String));
        setSelectedIds((current) => current.filter((id) => !sentIds.has(id)));
      } else {
        setError(result?.errors ? Object.values(result.errors).flat().join(' ') : errorText(requestError));
      }
    } finally {
      setBusy(false);
    }
  };

  const emailCustomers = customers.filter((customer) => customer.email);
  const allPageSelected = emailCustomers.length > 0 && emailCustomers.every((customer) => selectedIds.includes(String(customer.id)));

  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold text-slate-900">Send email with Gmail</h2><p className="mt-1 text-sm text-slate-500">Each selected customer receives an individual email.</p></div>
      {gmail.connected ? <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">{gmail.email}</span><button type="button" onClick={disconnect} disabled={busy} className={secondaryButton}><Unlink size={15} className="mr-1 inline" />Disconnect</button></div> : <button type="button" onClick={connect} disabled={loading || !gmail.configured} className={primaryButton}><Link2 size={16} className="mr-1 inline" />{loading ? 'Checking…' : 'Connect Gmail'}</button>}
    </header>
    {!gmail.configured && !loading && <Notice tone="error">Gmail OAuth setup is incomplete. Add {gmail.missing_configuration?.join(' and ') || 'the missing Gmail OAuth credentials'} to server/.env. In Google Cloud, authorize this redirect URI: {gmail.redirect_uri}</Notice>}
    {!gmail.connected && gmail.configured && !loading && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Connect the Gmail account you want to send from. Google grants this app permission to send email only.</p>}
    {error && <Notice tone="error">{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    <form onSubmit={send} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="block min-w-64 flex-1 text-sm font-medium text-slate-700">Find customers by name, email or phone
          <span className="relative mt-1.5 block"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className={`${inputClass} mt-0 pl-9`} placeholder="Search customers" /></span>
        </label>
        <span className="text-sm font-semibold text-slate-600">{selectedIds.length}/50 selected</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="flex items-center gap-3 border-b bg-slate-50 px-4 py-3 text-xs font-bold uppercase text-slate-500"><input type="checkbox" checked={allPageSelected} onChange={(event) => togglePage(event.target.checked)} aria-label="Select all customers on this page" />Customer</div>
        {customersLoading ? <p className="p-5 text-center text-sm text-slate-500">Loading customers…</p> : emailCustomers.length ? <div className="max-h-64 divide-y overflow-y-auto">{emailCustomers.map((customer) => <label key={customer.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"><input type="checkbox" checked={selectedIds.includes(String(customer.id))} onChange={(event) => toggleCustomer(customer.id, event.target.checked)} /><span className="min-w-0"><span className="block truncate font-semibold text-slate-800">{customer.name}</span><span className="block truncate text-xs text-slate-500">{customer.email}</span></span></label>)}</div> : <p className="p-5 text-center text-sm text-slate-500">No customers with email addresses found.</p>}
        <div className="flex items-center justify-between border-t px-4 py-2"><button type="button" disabled={page <= 1 || customersLoading} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 disabled:opacity-40"><ArrowLeft size={15} />Previous</button><span className="text-xs text-slate-500">Page {page} of {lastPage}</span><button type="button" disabled={page >= lastPage || customersLoading} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 disabled:opacity-40">Next<ArrowRight size={15} /></button></div>
      </div>
      <label className="block text-sm font-medium text-slate-700">Subject<input required maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} className={inputClass} /></label>
      <label className="block text-sm font-medium text-slate-700">Message<textarea required maxLength={10000} rows={6} value={message} onChange={(event) => setMessage(event.target.value)} className={inputClass} /></label>
      <label className="flex items-start gap-2 text-sm leading-5 text-slate-600"><input required type="checkbox" checked={hasMarketingConsent} onChange={(event) => setHasMarketingConsent(event.target.checked)} className="mt-1" />I confirm the selected customers agreed to receive marketing emails, and this message contains appropriate sender identification and opt-out instructions.</label>
      <button type="submit" disabled={!gmail.connected || !selectedIds.length || !subject.trim() || !message.trim() || !hasMarketingConsent || busy} className={primaryButton}><Send size={16} className="mr-1 inline" />{busy ? 'Sending…' : `Send to ${selectedIds.length || 'selected customers'}`}</button>
    </form>
  </section>;
}

function AffiliatePage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(emptyAffiliate()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(rows(await marketingAPI.getAffiliates())); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(emptyAffiliate()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, code: form.code.trim().toUpperCase(), commission_rate: Number(form.commission_rate) }; if (editId) await marketingAPI.updateAffiliate(editId, payload); else await marketingAPI.createAffiliate(payload); setNotice('Affiliate partner saved.'); reset(); await load(); } catch (e) { setError(e.response?.data?.errors ? Object.values(e.response.data.errors).flat().join(' ') : errorText(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete affiliate ${item.name}?`)) return; try { await marketingAPI.deleteAffiliate(item.id); await load(); } catch (e) { setError(errorText(e)); } };
  return <Workspace title="Affiliate & Referrals" subtitle="Manage affiliate partner details, unique codes, and commission rates.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4"><Field label="Partner name"><input required maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field><Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} /></Field><Field label="Referral code"><input required maxLength={40} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputClass} /></Field><Field label="Commission (%)"><input required type="number" min="0" max="100" step="0.01" value={form.commission_rate} onChange={(e) => setForm({ ...form, commission_rate: e.target.value })} className={inputClass} /></Field><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active partner</label>{error && <div className="sm:col-span-2 xl:col-span-4"><Notice tone="error">{error}</Notice></div>}{notice && <div className="sm:col-span-2 xl:col-span-4"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2 xl:col-span-4"><button disabled={busy} className={primaryButton}>{editId ? 'Save partner' : 'Add partner'}</button>{editId && <button type="button" onClick={reset} className={secondaryButton}>Cancel</button>}</div></form>
    <ListShell title="Affiliate partners" loading={loading} empty="No affiliate partners registered.">{items.map((item) => <ListRow key={item.id} title={item.name} detail={`${item.email} · Code ${item.code} · ${item.commission_rate}% commission`} status={item.is_active ? 'Active' : 'Inactive'} onEdit={() => { setEditId(item.id); setForm({ ...emptyAffiliate(), ...item }); }} onDelete={() => remove(item)} />)}</ListShell>
    <p className="text-xs leading-5 text-slate-500">Partner records and referral codes are managed here. Referral click and commission payout tracking are not connected yet.</p>
  </Workspace>;
}

function Workspace({ title, subtitle, children }) {
  return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Marketing & Promotions</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></header>{children}</section>;
}

function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
function ListShell({ title, loading, empty, children }) { return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading…</p> : children.length ? <div className="divide-y divide-slate-100">{children}</div> : <p className="p-8 text-center text-sm text-slate-500">{empty}</p>}</section>; }
function ListRow({ title, detail, status, onEdit, onDelete }) { return <article className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-semibold text-slate-800">{title}</p><p className="mt-1 truncate text-sm text-slate-500">{detail}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{status}</span><button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="rounded-lg border p-2 text-slate-700 hover:bg-slate-50"><Pencil size={15} /></button><button type="button" onClick={onDelete} aria-label={`Delete ${title}`} className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button></div></article>; }
function Notice({ children, tone = 'success' }) { return <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${tone === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }

const inputClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const primaryButton = 'rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
const secondaryButton = 'rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700';
