'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CircleDollarSign, ClipboardCheck, Pencil, Store, Users } from 'lucide-react';
import { managementAPI } from '../../services/apiService';

const dataRows = (response) => response?.data?.data || [];
const errorText = (error) => error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(' ') : error.response?.data?.message || 'The request could not be completed.';
const emptyStore = () => ({ store_name: '', description: '', support_email: '', support_phone: '', is_active: true });
const fieldClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const primaryClass = 'rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';

export function VendorManagementDashboard({ navigateTo }) {
  const [counts, setCounts] = useState({ vendors: 0, requests: 0, stores: 0, commissions: 0, payouts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([managementAPI.getVendors(), managementAPI.getSellerApplications(), managementAPI.getVendorStores(), managementAPI.getVendorCommissions(), managementAPI.getPayouts()])
      .then(([vendors, requests, stores, commissions, payouts]) => setCounts({
        vendors: dataRows(vendors).length,
        requests: requests.data?.data?.length || 0,
        stores: dataRows(stores).length,
        commissions: dataRows(commissions).length,
        payouts: dataRows(payouts).filter((payout) => payout.payee_type === 'vendor').length,
      }))
      .catch((requestError) => setError(errorText(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    ['VendorList', 'Approved Vendors', 'View approved sellers and vendor contacts.', Users, counts.vendors],
    ['VendorRequests', 'Pending Approvals', 'Review new seller registration requests.', ClipboardCheck, counts.requests],
    ['VendorCommissions', 'Commissions & Payouts', 'Manage vendor commission rates and payout records.', CircleDollarSign, counts.commissions],
    ['VendorStores', 'Store Settings', 'Edit each vendorâ€™s public store profile and contact details.', Store, counts.stores],
  ];
  return <section className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Marketplace operations</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Seller / Vendor Management</h1><p className="mt-2 text-sm text-slate-500">Review applications, manage vendor store profiles, commissions, and payouts.</p></header>
    {error && <Notice error>{error}</Notice>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([id, title, description, Icon, count]) => <button type="button" key={id} onClick={() => navigateTo(id)} className="rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"><div className="flex items-start justify-between"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700"><Icon size={20} /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">{loading ? 'â€¦' : count}</span></div><h2 className="mt-4 font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-700">Open list <ArrowRight size={14} /></span></button>)}</div>
    <button type="button" onClick={() => navigateTo('Payouts')} className="flex w-full items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50 p-5 text-left"><span><b className="block text-indigo-950">Vendor payout register</b><span className="mt-1 block text-sm text-indigo-800">{loading ? 'â€¦' : counts.payouts} vendor payout records in Finance.</span></span><span className="rounded-lg bg-white p-2 text-indigo-700"><ArrowRight size={18} /></span></button>
  </section>;
}

export function VendorWorkspace({ page, navigateTo }) {
  if (page === 'VendorList') return <ApprovedVendorsPage navigateTo={navigateTo} />;
  if (page === 'VendorRequests') return <VendorRequestsPage />;
  if (page === 'VendorCommissions') return <VendorCommissionsPage navigateTo={navigateTo} />;
  if (page === 'VendorStores') return <VendorStoresPage />;
  return <VendorManagementDashboard navigateTo={navigateTo} />;
}

function ApprovedVendorsPage({ navigateTo }) {
  const [vendors, setVendors] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setVendors(dataRows(await managementAPI.getVendors())); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  return <Workspace title="Approved Vendors" subtitle="Approved seller accounts and their store contacts.">
    {error && <Notice error>{error}</Notice>}
    <Table title="Vendor directory" loading={loading} empty="No approved vendors yet." headers={['Vendor / store', 'Owner account', 'Contact', 'Commission', 'Store']}>
      {vendors.map((vendor) => <tr key={vendor.id} className="border-t"><td className="px-4 py-3"><p className="font-semibold text-slate-800">{vendor.store_name}</p><p className="text-xs text-slate-500">{vendor.description || 'No store description'}</p></td><td className="px-4 py-3"><p className="text-slate-800">{vendor.name}</p><p className="text-xs text-slate-500">{vendor.username || vendor.email}</p></td><td className="px-4 py-3 text-sm text-slate-600">{vendor.support_email || vendor.email}<br />{vendor.support_phone || vendor.phone || 'No phone'}</td><td className="px-4 py-3">{vendor.commission_rate}%</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${vendor.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{vendor.is_active ? 'Active' : 'Inactive'}</span></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => navigateTo('VendorStores')} className="text-sm font-semibold text-indigo-700">Store settings</button></td></tr>)}
    </Table>
  </Workspace>;
}

function VendorRequestsPage() {
  const [requests, setRequests] = useState([]); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { const response = await managementAPI.getSellerApplications(); setRequests(response.data?.data || []); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const review = async (seller, sellerStatus) => { setBusy(String(seller.id)); setError(''); setNotice(''); try { await managementAPI.reviewSellerApplication(seller.id, sellerStatus); setNotice(`${seller.name}: ${sellerStatus}.`); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(''); } };
  return <Workspace title="Pending Vendor Approvals" subtitle="Approve sellers to enable seller login, or reject an application.">
    {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    <section className="overflow-hidden rounded-2xl border bg-white"><header className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="font-bold text-slate-900">Seller applications</h2><p className="mt-1 text-xs text-slate-500">New applications use the existing seller registration form.</p></div><button type="button" onClick={load} className="text-sm font-semibold text-indigo-700">Refresh</button></header>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading requestsâ€¦</p> : requests.length ? <div className="divide-y">{requests.map((seller) => <article key={seller.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><h3 className="font-bold text-slate-900">{seller.name}</h3><p className="mt-1 text-sm text-slate-600">{seller.email} Â· User ID: {seller.username}</p><p className="mt-1 text-xs text-slate-500">Applied {seller.created_at ? new Date(seller.created_at).toLocaleDateString() : 'date unavailable'}</p></div><div className="flex gap-2"><button type="button" disabled={busy === String(seller.id)} onClick={() => review(seller, 'approved')} className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-60">Approve</button><button type="button" disabled={busy === String(seller.id)} onClick={() => review(seller, 'rejected')} className="rounded-lg border border-red-200 px-3.5 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">Reject</button></div></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No pending vendor applications.</p>}</section>
  </Workspace>;
}

function VendorCommissionsPage({ navigateTo }) {
  const [vendors, setVendors] = useState([]); const [payouts, setPayouts] = useState([]); const [drafts, setDrafts] = useState({}); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { const [vendorResponse, payoutResponse] = await Promise.all([managementAPI.getVendorCommissions(), managementAPI.getPayouts()]); const rows = dataRows(vendorResponse); setVendors(rows); setDrafts(Object.fromEntries(rows.map((vendor) => [vendor.id, String(vendor.commission_rate)]))); setPayouts(dataRows(payoutResponse).filter((item) => item.payee_type === 'vendor')); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (vendor) => { setSaving(String(vendor.id)); setError(''); setNotice(''); try { await managementAPI.updateVendorCommission(vendor.id, Number(drafts[vendor.id])); setNotice(`Commission rate saved for ${vendor.store_name}.`); await load(); } catch (e) { setError(errorText(e)); } finally { setSaving(''); } };
  return <Workspace title="Vendor Commissions & Payouts" subtitle="Set commission rates and review manually recorded vendor payouts.">
    {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    <section className="overflow-hidden rounded-2xl border bg-white"><header className="flex items-center justify-between border-b px-5 py-4"><div><h2 className="font-bold text-slate-900">Commission rates</h2><p className="mt-1 text-xs text-slate-500">Default rate is 5% until changed.</p></div><button type="button" onClick={() => navigateTo('Payouts')} className="rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white">Open payout register</button></header>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading vendorsâ€¦</p> : vendors.length ? <div className="divide-y">{vendors.map((vendor) => <article key={vendor.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div><p className="font-semibold text-slate-800">{vendor.store_name}</p><p className="text-xs text-slate-500">{vendor.name} Â· {payouts.filter((payout) => payout.payee_name.toLowerCase() === vendor.store_name.toLowerCase() || payout.payee_name.toLowerCase() === vendor.name.toLowerCase()).length} payout records</p></div><div className="flex items-end gap-2"><label className="text-xs font-medium text-slate-600">Commission %<input type="number" min="0" max="100" step="0.01" value={drafts[vendor.id] ?? ''} onChange={(e) => setDrafts({ ...drafts, [vendor.id]: e.target.value })} className="mt-1 block w-28 rounded-lg border p-2 text-sm" /></label><button type="button" disabled={saving === String(vendor.id) || drafts[vendor.id] === ''} onClick={() => save(vendor)} className="rounded-lg border px-3 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-50">Save</button></div></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">Approve vendors to configure commission rates.</p>}</section>
    <section className="rounded-2xl border bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold text-slate-900">Vendor payout records</h2><p className="mt-1 text-sm text-slate-500">Payout amounts and payment status are maintained in Finance.</p></div><button type="button" onClick={() => navigateTo('Payouts')} className="text-sm font-semibold text-indigo-700">Manage payouts</button></div><p className="mt-4 text-2xl font-bold text-slate-900">{loading ? 'â€¦' : payouts.length}</p><p className="text-xs text-slate-500">recorded vendor payouts</p></section>
    <p className="text-xs leading-5 text-slate-500">Commission rates are saved per vendor. The current catalog/order data does not calculate vendor sales or accrued commissions automatically.</p>
  </Workspace>;
}

function VendorStoresPage() {
  const [stores, setStores] = useState([]); const [form, setForm] = useState(emptyStore()); const [editId, setEditId] = useState(null); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setStores(dataRows(await managementAPI.getVendorStores())); setError(''); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setEditId(null); setForm(emptyStore()); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { await managementAPI.updateVendorStore(editId, { ...form, support_email: form.support_email || null, support_phone: form.support_phone || null, description: form.description || null }); setNotice('Vendor store settings updated.'); reset(); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); } };
  return <Workspace title="Vendor Store Settings" subtitle="Edit approved vendorsâ€™ storefront names, descriptions, and support contacts.">
    {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    {editId && <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"><h2 className="sm:col-span-2 font-bold text-slate-900">Edit store profile</h2><Field label="Store name"><input required maxLength={160} value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} className={fieldClass} /></Field><Field label="Support email"><input type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} className={fieldClass} /></Field><Field label="Support phone"><input maxLength={32} value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} className={fieldClass} /></Field><Field label="Description"><textarea rows={3} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={fieldClass} /></Field><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Store active</label><div className="flex gap-2 sm:col-span-2"><button disabled={busy} className={primaryClass}>{busy ? 'Savingâ€¦' : 'Save store settings'}</button><button type="button" onClick={reset} className="rounded-lg border px-4 py-2.5 text-sm font-semibold">Cancel</button></div></form>}
    <Table title="Vendor stores" loading={loading} empty="Approve a vendor to configure its store." headers={['Store', 'Vendor account', 'Support contact', 'Status']}>
      {stores.map((store) => <tr key={store.id} className="border-t"><td className="px-4 py-3"><p className="font-semibold text-slate-800">{store.store_name}</p><p className="text-xs text-slate-500">{store.description || 'No description'}</p></td><td className="px-4 py-3 text-sm text-slate-700">{store.name}<p className="text-xs text-slate-500">{store.email}</p></td><td className="px-4 py-3 text-sm text-slate-600">{store.support_email || 'â€”'}<p>{store.support_phone || 'â€”'}</p></td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${store.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{store.is_active ? 'Active' : 'Inactive'}</span></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => { setEditId(store.id); setForm({ ...emptyStore(), store_name: store.store_name, description: store.description || '', support_email: store.support_email || '', support_phone: store.support_phone || '', is_active: store.is_active }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold"><Pencil size={14} />Edit</button></td></tr>)}
    </Table>
    <p className="text-xs leading-5 text-slate-500">These settings are saved for admin management. Public vendor storefront routing is not connected yet.</p>
  </Workspace>;
}

function Workspace({ title, subtitle, children }) { return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Seller / Vendor Management</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></header>{children}</section>; }
function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
function Table({ title, loading, empty, headers, children }) { return <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loadingâ€¦</p> : children.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{headers.map((header) => <th key={header} className="px-4 py-3">{header}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>{children}</tbody></table></div> : <p className="p-8 text-center text-sm text-slate-500">{empty}</p>}</section>; }
function Notice({ children, error = false }) { return <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }
