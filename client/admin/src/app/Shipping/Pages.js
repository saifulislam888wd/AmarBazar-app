'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, MapPinned, PackageCheck, Pencil, Radio, Trash2, Truck, Users } from 'lucide-react';
import { managementAPI, orderAPI, shippingAPI } from '../../services/apiService';

const list = (response) => response?.data?.data || [];
const errorMessage = (error) => error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(' ') : error.response?.data?.message || 'The request could not be completed.';
const inputClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const buttonClass = 'rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
const blankZone = () => ({ name: '', city: '', area: '', delivery_fee: 0, estimated_days: 2, is_active: true });
const blankCourier = () => ({ provider: '', base_url: '', environment: 'sandbox', api_key: '', api_secret: '', is_active: false });
const blankAgent = () => ({ name: '', phone: '', email: '', vehicle_type: '', zone_ids: [], status: 'available' });
const localDate = (value) => value ? new Date(value).toLocaleDateString() : '—';

export function AdminShippingDashboard({ navigateTo }) {
  const [stats, setStats] = useState({ orders: 0, zones: 0, couriers: 0, agents: 0, challans: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    Promise.all([managementAPI.getOrders(), shippingAPI.getZones(), shippingAPI.getCouriers(), shippingAPI.getAgents(), orderAPI.getAllChallansForAdmin()])
      .then(([orders, zones, couriers, agents, challans]) => {
        const orderRows = orders.data?.data || [];
        setRecentOrders(orderRows.slice(0, 6));
        setStats({ orders: Number(orders.data?.total ?? orderRows.length), zones: list(zones).length, couriers: list(couriers).filter((item) => item.is_active).length, agents: list(agents).filter((item) => item.status === 'available').length, challans: Array.isArray(challans.data) ? challans.data.length : 0 });
      })
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const links = [
    ['ShippingZones', 'Delivery zones & rates', 'Manage service areas, delivery fees, and estimated days.', MapPinned, stats.zones],
    ['CourierAPI', 'Courier partner setup', 'Save provider endpoints and sandbox or production settings.', Radio, stats.couriers],
    ['DeliveryAgents', 'Delivery agents', 'Maintain rider contacts, service areas, and availability.', Users, stats.agents],
    ['admin-orders', 'Order fulfilment', 'Review and update the store’s incoming orders.', PackageCheck, stats.orders],
    ['admin-challans', 'Challans', 'Create and print customer delivery challans.', Truck, stats.challans],
  ];

  return <section className="mx-auto max-w-7xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">Fulfilment workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Shipping & Logistics</h1><p className="mt-2 text-sm text-slate-500">Coordinate delivery areas, courier settings, agents, orders, and challans.</p></header>
    {error && <Notice error>{error}</Notice>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Stat icon={PackageCheck} title="Orders" value={loading ? '…' : stats.orders} /><Stat icon={MapPinned} title="Delivery zones" value={loading ? '…' : stats.zones} /><Stat icon={Radio} title="Active couriers" value={loading ? '…' : stats.couriers} /><Stat icon={Users} title="Available agents" value={loading ? '…' : stats.agents} /><Stat icon={Truck} title="Challans" value={loading ? '…' : stats.challans} /></div>
    <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
      <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">Latest orders</h2><p className="mt-1 text-xs text-slate-500">Open the order workspace to continue fulfilment.</p></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading orders…</p> : recentOrders.length ? <div className="divide-y">{recentOrders.map((order) => <button key={order.id} type="button" onClick={() => navigateTo('admin-orders')} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50"><span><b className="block text-sm text-slate-800">{order.order_number || `Order #${order.id}`}</b><span className="text-xs text-slate-500">{order.user?.name || order.shipping_name || 'Customer'} · {localDate(order.created_at)}</span></span><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold capitalize text-sky-800">{String(order.status || 'pending').replaceAll('_', ' ')}</span></button>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No recent orders.</p>}</section>
      <section className="grid gap-3 sm:grid-cols-2">{links.map(([id, title, description, Icon, count]) => <button key={id} type="button" onClick={() => navigateTo(id)} className="rounded-2xl border bg-white p-4 text-left transition hover:border-sky-300 hover:shadow-sm"><span className="flex items-center justify-between"><span className="rounded-xl bg-sky-50 p-2 text-sky-700"><Icon size={19} /></span><span className="text-lg font-bold text-slate-800">{loading ? '…' : count}</span></span><h3 className="mt-3 font-bold text-slate-900">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-sky-700">Open page <ArrowRight size={13} /></span></button>)}</section>
    </div>
  </section>;
}

export function ShippingWorkspace({ page, navigateTo }) {
  if (page === 'ShippingZones') return <ShippingZonesPage />;
  if (page === 'CourierAPI' || page === 'CourierIntegration') return <CourierPage />;
  if (page === 'DeliveryAgents') return <DeliveryAgentsPage />;
  return <AdminShippingDashboard navigateTo={navigateTo} />;
}

function ShippingZonesPage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(blankZone()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(list(await shippingAPI.getZones())); setError(''); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(blankZone()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, delivery_fee: Number(form.delivery_fee), estimated_days: Number(form.estimated_days) }; if (editId) await shippingAPI.updateZone(editId, payload); else await shippingAPI.createZone(payload); setNotice('Delivery zone saved.'); reset(); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const remove = async (zone) => { if (!window.confirm(`Delete zone “${zone.name}”?`)) return; try { await shippingAPI.deleteZone(zone.id); await load(); } catch (e) { setError(errorMessage(e)); } };
  return <Workspace title="Delivery Zones & Rates" subtitle="Define delivery coverage areas and the fee and estimate shown for each zone.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-5"><Field label="Zone name"><input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} placeholder="Inside Dhaka" /></Field><Field label="City / district"><input required maxLength={120} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={input} /></Field><Field label="Area / coverage"><input maxLength={160} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={input} placeholder="Optional area details" /></Field><Field label="Delivery fee (BDT)"><input required type="number" min="0" step="0.01" value={form.delivery_fee} onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })} className={input} /></Field><Field label="Estimated days"><input required type="number" min="0" max="90" value={form.estimated_days} onChange={(e) => setForm({ ...form, estimated_days: e.target.value })} className={input} /></Field><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label><div className="flex gap-2 sm:col-span-2 xl:col-span-5"><button disabled={busy} className={primary}>{editId ? 'Save zone' : 'Add zone'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div></form>
    {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}
    <List title="Shipping zones" loading={loading} empty="No delivery zones configured.">{items.map((zone) => <Item key={zone.id} title={`${zone.name} · ${zone.city}`} detail={`${zone.area || 'All areas'} · ৳${zone.delivery_fee} · ${zone.estimated_days} day(s)`} status={zone.is_active ? 'Active' : 'Inactive'} onEdit={() => { setEditId(zone.id); setForm({ ...blankZone(), ...zone }); }} onDelete={() => remove(zone)} />)}</List>
    <p className="text-xs text-slate-500">Saved delivery fees are not yet connected to the customer checkout calculator.</p>
  </Workspace>;
}

function CourierPage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(blankCourier()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setItems(list(await shippingAPI.getCouriers())); setError(''); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(blankCourier()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, base_url: form.base_url || null }; if (editId) await shippingAPI.updateCourier(editId, payload); else await shippingAPI.createCourier(payload); setNotice('Courier configuration saved.'); reset(); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Remove ${item.provider} settings?`)) return; try { await shippingAPI.deleteCourier(item.id); await load(); } catch (e) { setError(errorMessage(e)); } };
  return <Workspace title="Courier Partner API" subtitle="Configure a courier partner’s endpoint and environment.">
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">Courier dispatch and tracking calls are not connected yet. API credentials are encrypted at rest; saving a connection does not send orders to a courier.</div>
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"><Field label="Provider name"><input required maxLength={80} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className={input} placeholder="Steadfast / RedX" /></Field><Field label="API base URL"><input type="url" value={form.base_url} onChange={(e) => setForm({ ...form, base_url: e.target.value })} className={input} placeholder="https://api.example.com" /></Field><Field label="Environment"><select value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })} className={input}><option value="sandbox">Sandbox</option><option value="production">Production</option></select></Field><Field label="API key"><input autoComplete="off" value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} className={input} placeholder={editId ? 'Leave blank to keep current key' : 'Optional'} /></Field><Field label="API secret"><input autoComplete="new-password" type="password" value={form.api_secret} onChange={(e) => setForm({ ...form, api_secret: e.target.value })} className={input} placeholder={editId ? 'Leave blank to keep current secret' : 'Optional'} /></Field><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Enabled</label>{error && <div className="sm:col-span-2"><Notice error>{error}</Notice></div>}{notice && <div className="sm:col-span-2"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2"><button disabled={busy} className={primary}>{editId ? 'Save settings' : 'Add courier'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div></form>
    <List title="Courier connections" loading={loading} empty="No courier partners configured.">{items.map((item) => <Item key={item.id} title={item.provider} detail={`${item.environment} · ${item.base_url || 'No API URL set'} · Credentials ${item.has_credentials ? 'saved' : 'not set'}`} status={item.is_active ? 'Enabled' : 'Disabled'} onEdit={() => { setEditId(item.id); setForm({ ...blankCourier(), ...item, api_key: '', api_secret: '' }); }} onDelete={() => remove(item)} />)}</List>
  </Workspace>;
}

function DeliveryAgentsPage() {
  const [items, setItems] = useState([]); const [zones, setZones] = useState([]); const [form, setForm] = useState(blankAgent()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { const [agents, zoneRows] = await Promise.all([shippingAPI.getAgents(), shippingAPI.getZones()]); setItems(list(agents)); setZones(list(zoneRows)); setError(''); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setForm(blankAgent()); setEditId(null); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, zone_ids: form.zone_ids.map(Number), email: form.email || null, vehicle_type: form.vehicle_type || null }; if (editId) await shippingAPI.updateAgent(editId, payload); else await shippingAPI.createAgent(payload); setNotice('Delivery agent saved.'); reset(); await load(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete agent ${item.name}?`)) return; try { await shippingAPI.deleteAgent(item.id); await load(); } catch (e) { setError(errorMessage(e)); } };
  return <Workspace title="Delivery Agents" subtitle="Maintain rider contact details, vehicle type, service areas, and availability.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-3"><Field label="Agent name"><input required maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></Field><Field label="Phone"><input required maxLength={32} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} /></Field><Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} /></Field><Field label="Vehicle type"><input maxLength={40} value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className={input} placeholder="Motorcycle / van" /></Field><Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={input}><option value="available">Available</option><option value="on_delivery">On delivery</option><option value="inactive">Inactive</option></select></Field><div><p className="mb-1.5 text-sm font-medium text-slate-700">Service zones</p><div className="max-h-32 overflow-y-auto rounded-lg border p-2">{zones.length ? zones.map((zone) => <label key={zone.id} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={form.zone_ids.map(String).includes(String(zone.id))} onChange={(e) => setForm({ ...form, zone_ids: e.target.checked ? [...form.zone_ids, zone.id] : form.zone_ids.filter((id) => String(id) !== String(zone.id)) })} />{zone.name} · {zone.city}</label>) : <p className="text-xs text-slate-500">Create a shipping zone first.</p>}</div></div>{error && <div className="sm:col-span-2 xl:col-span-3"><Notice error>{error}</Notice></div>}{notice && <div className="sm:col-span-2 xl:col-span-3"><Notice>{notice}</Notice></div>}<div className="flex gap-2 sm:col-span-2 xl:col-span-3"><button disabled={busy} className={primary}>{editId ? 'Save agent' : 'Add agent'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div></form>
    <List title="Delivery agents" loading={loading} empty="No delivery agents registered.">{items.map((item) => { const assignedZones = zones.filter((zone) => (item.zone_ids || []).map(String).includes(String(zone.id))).map((zone) => zone.name); return <Item key={item.id} title={item.name} detail={`${item.phone} · ${item.vehicle_type || 'Vehicle not specified'} · ${assignedZones.join(', ') || 'No zones assigned'}`} status={item.status.replaceAll('_', ' ')} onEdit={() => { setEditId(item.id); setForm({ ...blankAgent(), ...item, zone_ids: (item.zone_ids || []).map(Number) }); }} onDelete={() => remove(item)} />; })}</List>
    <p className="text-xs text-slate-500">Agent availability is managed here; orders are not assigned to delivery agents automatically.</p>
  </Workspace>;
}

function Workspace({ title, subtitle, children }) { return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">Shipping & Logistics</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></header>{children}</section>; }
function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
function List({ title, loading, empty, children }) { return <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading…</p> : children.length ? <div className="divide-y">{children}</div> : <p className="p-8 text-center text-sm text-slate-500">{empty}</p>}</section>; }
function Item({ title, detail, status, onEdit, onDelete }) { return <article className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-semibold text-slate-800">{title}</p><p className="mt-1 truncate text-sm text-slate-500">{detail}</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">{status}</span><button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="rounded-lg border p-2"><Pencil size={15} /></button><button type="button" onClick={onDelete} aria-label={`Delete ${title}`} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={15} /></button></div></article>; }
function Notice({ children, error = false }) { return <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }
function Stat({ icon: Icon, title, value }) { return <article className="flex items-center gap-3 rounded-2xl border bg-white p-4"><span className="rounded-xl bg-sky-50 p-2.5 text-sky-700"><Icon size={18} /></span><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="text-2xl font-bold text-slate-900">{value}</p></div></article>; }

const input = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const primary = 'rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
const secondary = 'rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700';
