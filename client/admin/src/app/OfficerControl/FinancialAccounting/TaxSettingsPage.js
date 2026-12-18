'use client';

import { useCallback, useEffect, useState } from 'react';
import { managementAPI } from '../../../services/apiService';
import {
  blankTax,
  errText,
  Field,
  input,
  List,
  money,
  Notice,
  primary,
  Record,
  secondary,
  Workspace,
} from './FinanceShared';

export default function TaxSettingsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blankTax());
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await managementAPI.getFinancialTaxRules();
      setItems(response.data?.data || []);
      setError('');
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => {
    setEditId(null);
    setForm(blankTax());
    setError('');
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setNotice('');
    setError('');
    setForm({
      ...blankTax(),
      ...item,
      jurisdiction: item.jurisdiction ?? '',
      is_active: Boolean(item.is_active),
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        rate: Number(form.rate),
        jurisdiction: form.jurisdiction?.trim() || null,
        is_active: Boolean(form.is_active),
      };

      if (editId) {
        await managementAPI.updateFinancialTaxRule(editId, payload);
        setNotice('Tax rule updated successfully.');
      } else {
        await managementAPI.createFinancialTaxRule(payload);
        setNotice('Tax rule added successfully.');
      }

      reset();
      await load();
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete tax rule “${item.name}”?`)) return;

    setError('');
    setNotice('');
    try {
      await managementAPI.deleteFinancialTaxRule(item.id);
      if (editId === item.id) reset();
      setNotice('Tax rule deleted.');
      await load();
    } catch (requestError) {
      setError(errText(requestError));
    }
  };

  return (
    <Workspace title="Tax & VAT Rules" subtitle="Maintain tax rates by name and jurisdiction.">
      <form
        onSubmit={save}
        className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Field label="Rule name">
          <input
            required
            maxLength={120}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            className={input}
            placeholder="e.g., Standard VAT 15%"
          />
        </Field>

        <Field label="Jurisdiction">
          <input
            maxLength={160}
            value={form.jurisdiction}
            onChange={(event) => setForm({ ...form, jurisdiction: event.target.value })}
            className={input}
            placeholder="Country, region, or city"
          />
        </Field>

        <Field label="Tax type">
          <select
            value={form.tax_type}
            onChange={(event) => setForm({ ...form, tax_type: event.target.value })}
            className={input}
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed BDT</option>
          </select>
        </Field>

        <Field label={form.tax_type === 'percentage' ? 'Rate (%)' : 'Amount (BDT)'}>
          <input
            required
            type="number"
            min="0"
            max={form.tax_type === 'percentage' ? 100 : undefined}
            step="0.01"
            value={form.rate}
            onChange={(event) => setForm({ ...form, rate: event.target.value })}
            className={input}
            placeholder={form.tax_type === 'percentage' ? '15.00' : '100.00'}
          />
        </Field>

        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2 xl:col-span-4">
          <input
            type="checkbox"
            checked={Boolean(form.is_active)}
            onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
            className="h-4 w-4 rounded border-slate-300"
          />
          Active rule
        </label>

        <div className="flex gap-2 sm:col-span-2 xl:col-span-4">
          <button type="submit" disabled={busy} className={primary}>
            {busy ? 'Saving...' : editId ? 'Update rule' : 'Add tax rule'}
          </button>
          {editId && (
            <button type="button" disabled={busy} onClick={reset} className={secondary}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && <Notice error>{error}</Notice>}
      {notice && <Notice>{notice}</Notice>}

      <List title="Tax rule list" loading={loading} empty="No tax rules configured.">
        {items.map((item) => (
          <Record
            key={item.id}
            title={item.name}
            detail={`${item.jurisdiction || 'All jurisdictions'} · ${
              item.tax_type === 'percentage' ? `${item.rate}%` : money(item.rate)
            }`}
            status={item.is_active ? 'Active' : 'Inactive'}
            onEdit={() => handleEdit(item)}
            onDelete={() => remove(item)}
          />
        ))}
      </List>

      <p className="text-xs leading-5 text-slate-500">
        Tax rules are saved for accounting reference; they are not yet applied to checkout totals.
      </p>
    </Workspace>
  );
}
