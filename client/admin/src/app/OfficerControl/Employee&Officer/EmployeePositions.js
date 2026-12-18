'use client';

import { useCallback, useEffect, useState } from 'react';
import { BriefcaseBusiness, Check, Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { managementAPI } from '../../../services/apiService';

const emptyForm = { title: '' };
export default function EmployeePositions() {
  const [positions, setPositions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPositions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await managementAPI.getEmployeePositions();
      setPositions(data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load ranks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPositions(); }, [loadPositions]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = { title: form.title.trim() };
      if (editingId) await managementAPI.updateEmployeePosition(editingId, payload);
      else await managementAPI.createEmployeePosition(payload);
      setNotice(editingId ? 'Rank updated.' : 'Rank created and added to Common Ranks.');
      resetForm();
      await loadPositions();
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Could not save the rank.');
    } finally {
      setSaving(false);
    }
  };

  const editPosition = (position) => {
    setEditingId(position.id);
    setForm({ title: position.title || '' });
    setError('');
    setNotice('');
  };

  const deletePosition = async (position) => {
    if (!window.confirm(`Delete the ${position.title} rank?`)) return;
    setDeletingId(String(position.id));
    setError('');
    setNotice('');
    try {
      await managementAPI.deleteEmployeePosition(position.id);
      if (String(editingId) === String(position.id)) resetForm();
      setNotice('Rank deleted.');
      await loadPositions();
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Could not delete the rank.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex items-start gap-3">
        <span className="rounded-xl bg-indigo-100 p-3 text-indigo-700"><BriefcaseBusiness size={22} /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Staff Management</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Ranks & Positions</h1>
          <p className="mt-1 text-sm text-slate-600">Create and manage rank titles. Saved ranks appear in Common Ranks.</p>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="font-bold text-slate-900">Common Ranks</h2></div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700">{positions.length} saved</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {positions.map((position) => (
            <span key={position.id} className="rounded-full border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800">{position.title}</span>
          ))}
          {!loading && positions.length === 0 && <span className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">No ranks created yet</span>}
        </div>
      </section>

      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-[1fr_auto] md:items-end">
        <label className="text-sm font-semibold text-slate-700">Rank title
          <input id="rank-title" required maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Executive Manager" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" />
        </label>
        <div className="flex gap-2">
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : editingId ? <Check size={16} /> : <Plus size={16} />}{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create rank'}</button>
          {editingId && <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-sm font-semibold text-slate-600"><X size={15} />Cancel</button>}
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-4"><div><h2 className="font-bold text-slate-900">Created Ranks</h2><p className="mt-1 text-xs text-slate-500">Ranks are available when assigning a staff account.</p></div><button type="button" onClick={loadPositions} className="text-sm font-semibold text-indigo-700 hover:text-indigo-900">Refresh</button></div>
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading ranks…</p> : positions.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No ranks created yet.</p> : (
          <ul className="divide-y divide-slate-100">
            {positions.map((position) => <li key={position.id} className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><BriefcaseBusiness size={18} /></span>
              <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{position.title}</p><p className="mt-1 text-xs text-slate-500">{Number(position.filled_count || 0)} staff</p></div>
              <button type="button" onClick={() => editPosition(position)} aria-label={`Edit ${position.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"><Edit3 size={16} /></button>
              <button type="button" disabled={deletingId === String(position.id)} onClick={() => deletePosition(position)} aria-label={`Delete ${position.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50">{deletingId === String(position.id) ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button>
            </li>)}
          </ul>
        )}
      </section>
    </section>
  );
}
