import { Pencil, Trash2 } from 'lucide-react';

export const today = new Date().toISOString().slice(0, 10);
export const monthStart = `${today.slice(0, 7)}-01`;
export const records = (response) => response?.data?.data || [];
export const errText = (error) => error.response?.data?.errors ? Object.values(error.response.data.errors).flat().join(' ') : error.response?.data?.message || 'Could not complete the request.';
export const money = (value) => `৳${Number(value || 0).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const blankTax = () => ({ name: '', jurisdiction: '', tax_type: 'percentage', rate: '', is_active: true });
export const blankGateway = () => ({ provider: '', merchant_id: '', environment: 'sandbox', public_key: '', secret_key: '', is_active: false });
export const blankPayout = () => ({ payee_name: '', payee_type: 'staff', reference: '', amount: '', payout_date: today, status: 'pending', note: '' });

export function Workspace({ title, subtitle, children }) { return <section className="mx-auto max-w-7xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Financial Accounting</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></header>{children}</section>; }
export function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
export function List({ title, loading, empty, children }) { return <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading…</p> : children.length ? <div className="divide-y">{children}</div> : <p className="p-8 text-center text-sm text-slate-500">{empty}</p>}</section>; }
export function Record({ title, detail, status, trailing, onEdit, onDelete }) { return <article className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="font-semibold text-slate-800">{title}</p><p className="mt-1 truncate text-sm text-slate-500">{detail}</p></div><div className="flex items-center gap-2">{trailing && <span className="font-bold text-slate-800">{trailing}</span>}{status && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">{status}</span>}{onEdit && <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="rounded-lg border p-2"><Pencil size={15} /></button>}{onDelete && <button type="button" onClick={onDelete} aria-label={`Delete ${title}`} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={15} /></button>}</div></article>; }
export function Stat({ title, value, icon: Icon }) { return <article className="flex items-center gap-3 rounded-2xl border bg-white p-4"><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><Icon size={18} /></span><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="text-xl font-bold text-slate-900">{value}</p></div></article>; }
export function Notice({ children, error = false }) { return <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }
export const input = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
export const primary = 'rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
export const secondary = 'rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700';
