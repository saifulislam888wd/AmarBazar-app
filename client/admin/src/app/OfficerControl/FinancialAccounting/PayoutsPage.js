'use client';

import { useCallback, useEffect, useState } from 'react';
import { managementAPI } from '../../../services/apiService';
import { blankPayout, errText, Field, input, List, money, Notice, primary, Record, secondary, Workspace } from './FinanceShared';

export default function PayoutsPage() {
  const [items, setItems] = useState([]); const [form, setForm] = useState(blankPayout()); const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); try { const response = await managementAPI.getPayouts(); setItems(response.data.data || []); setError(''); } catch (requestError) { setError(errText(requestError)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setEditId(null); setForm(blankPayout()); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); setNotice(''); try { const payload = { ...form, amount: Number(form.amount), reference: form.reference || null, note: form.note || null }; if (editId) await managementAPI.updatePayout(editId, payload); else await managementAPI.createPayout(payload); setNotice('Payout record saved.'); reset(); await load(); } catch (requestError) { setError(errText(requestError)); } finally { setBusy(false); } };
  const remove = async (item) => { if (!window.confirm(`Delete payout record for ${item.payee_name}?`)) return; try { await managementAPI.deletePayout(item.id); await load(); } catch (requestError) { setError(errText(requestError)); } };
  return <Workspace title="Vendor & Staff Payouts" subtitle="Record payable amounts, references, dates, and payment status.">
    <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-3">
      <Field label="Payee"><input required maxLength={160} value={form.payee_name} onChange={(event) => setForm({ ...form, payee_name: event.target.value })} className={input} /></Field>
      <Field label="Payee type"><select value={form.payee_type} onChange={(event) => setForm({ ...form, payee_type: event.target.value })} className={input}><option value="staff">Staff</option><option value="vendor">Vendor</option></select></Field>
      <Field label="Amount (BDT)"><input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className={input} /></Field>
      <Field label="Reference"><input maxLength={120} value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} className={input} placeholder="Transfer / voucher ID" /></Field>
      <Field label="Payout date"><input required type="date" value={form.payout_date} onChange={(event) => setForm({ ...form, payout_date: event.target.value })} className={input} /></Field>
      <Field label="Status"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className={input}><option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option></select></Field>
      <Field label="Note"><input maxLength={2000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className={input} /></Field>
      {error && <div className="sm:col-span-2 xl:col-span-3"><Notice error>{error}</Notice></div>}{notice && <div className="sm:col-span-2 xl:col-span-3"><Notice>{notice}</Notice></div>}
      <div className="flex gap-2 sm:col-span-2 xl:col-span-3"><button disabled={busy} className={primary}>{editId ? 'Save payout' : 'Add payout record'}</button>{editId && <button type="button" onClick={reset} className={secondary}>Cancel</button>}</div>
    </form>
    <List title="Payout register" loading={loading} empty="No payout records yet.">{items.map((item) => <Record key={item.id} title={item.payee_name} detail={`${item.payee_type} · ${item.reference || 'No reference'} · ${item.payout_date}`} trailing={money(item.amount)} status={item.status} onEdit={() => { setEditId(item.id); setForm({ ...blankPayout(), ...item, payout_date: String(item.payout_date).slice(0, 10) }); }} onDelete={() => remove(item)} />)}</List>
    <p className="text-xs text-slate-500">This is a manual payout register; it does not initiate bank or mobile wallet transfers.</p>
  </Workspace>;
}
