'use client';

import { useCallback, useEffect, useState } from 'react';
import { managementAPI } from '../../../services/apiService';
import {
  blankGateway,
  errText,
  Field,
  input,
  List,
  Notice,
  primary,
  Record,
  secondary,
  Workspace,
} from './FinanceShared';

export default function PaymentGatewaysPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blankGateway());
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await managementAPI.getPaymentGateways();
      const list = response?.data?.data;
      setItems(Array.isArray(list) ? list : []);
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

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const reset = () => {
    setEditId(null);
    setForm(blankGateway());
    setError('');
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.provider?.trim()) {
      setError('Provider name is required.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      const payload = {
        ...form,
        provider: form.provider.trim(),
        merchant_id: form.merchant_id?.trim() || null,
        public_key: form.public_key?.trim() || null,
      };

      // এডিট করার সময় secret_key ফাঁকা থাকলে তা পেলোড থেকে বাদ দেওয়া হলো, যাতে আগের সেভ করা key মুছে না যায়
      if (editId && !payload.secret_key) {
        delete payload.secret_key;
      }

      if (editId) {
        await managementAPI.updatePaymentGateway(editId, payload);
        setNotice('Gateway record updated.');
      } else {
        await managementAPI.createPaymentGateway(payload);
        setNotice('Gateway record added.');
      }

      reset();
      await load();
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setError('');
    setNotice('');
    setForm({
      ...blankGateway(),
      ...item,
      merchant_id: item.merchant_id || '',
      public_key: item.public_key || '',
      secret_key: '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove ${item.provider} gateway record?`)) return;

    setError('');
    setNotice('');
    try {
      await managementAPI.deletePaymentGateway(item.id);
      if (editId === item.id) reset();
      setNotice(`${item.provider} gateway record removed.`);
      await load();
    } catch (requestError) {
      setError(errText(requestError));
    }
  };

  return (
    <Workspace
      title="Payment Gateway Records"
      subtitle="Manage gateway names, merchant identifiers, environments, and credentials."
    >
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-5 text-amber-900">
        Secret keys are encrypted in storage. These records are not yet wired into checkout; the live payment flow continues to use the application&apos;s existing configuration.
      </div>

      <form
        onSubmit={save}
        className={`grid gap-4 rounded-2xl border bg-white p-5 transition-colors sm:grid-cols-2 ${
          editId ? 'border-slate-400 ring-1 ring-slate-200' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between sm:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editId ? 'Edit Payment Gateway' : 'Add Payment Gateway'}
          </h2>
          {editId && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Editing mode
            </span>
          )}
        </div>

        <Field label="Provider">
          <input
            required
            maxLength={100}
            value={form.provider}
            onChange={(e) => updateField('provider', e.target.value)}
            className={input}
            placeholder="SSLCommerz, bKash, Nagad"
          />
        </Field>

        <Field label="Merchant ID">
          <input
            maxLength={160}
            value={form.merchant_id}
            onChange={(e) => updateField('merchant_id', e.target.value)}
            className={input}
            placeholder="e.g. amarbazar_live"
          />
        </Field>

        <Field label="Environment">
          <select
            value={form.environment}
            onChange={(e) => updateField('environment', e.target.value)}
            className={input}
          >
            <option value="sandbox">Sandbox</option>
            <option value="production">Production</option>
          </select>
        </Field>

        <Field label="Public key">
          <input
            autoComplete="off"
            value={form.public_key}
            onChange={(e) => updateField('public_key', e.target.value)}
            className={input}
            placeholder="Store ID / App Key"
          />
        </Field>

        <Field label="Secret key">
          <input
            type="password"
            autoComplete="new-password"
            value={form.secret_key}
            onChange={(e) => updateField('secret_key', e.target.value)}
            className={input}
            placeholder={editId ? 'Leave blank to keep current key' : 'Enter secret key'}
          />
        </Field>

        <div className="flex items-center pt-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.is_active)}
              onChange={(e) => updateField('is_active', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Enabled
          </label>
        </div>

        {error && (
          <div className="sm:col-span-2">
            <Notice error>{error}</Notice>
          </div>
        )}

        {notice && (
          <div className="sm:col-span-2">
            <Notice>{notice}</Notice>
          </div>
        )}

        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={busy} className={primary}>
            {busy ? 'Saving...' : editId ? 'Save gateway' : 'Add gateway'}
          </button>
          {editId && (
            <button
              type="button"
              onClick={reset}
              disabled={busy}
              className={secondary || 'rounded-lg border px-4 py-2.5 text-sm font-semibold'}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <List
        title="Payment gateways"
        loading={loading}
        empty="No gateway records configured."
      >
        {items.map((item) => (
          <Record
            key={item.id}
            title={item.provider}
            detail={`${item.environment} · Merchant ${item.merchant_id || 'not set'} · Secret ${
              item.has_secret ? 'saved' : 'not set'
            }`}
            status={item.is_active ? 'Enabled' : 'Disabled'}
            onEdit={() => handleEdit(item)}
            onDelete={() => remove(item)}
          />
        ))}
      </List>
    </Workspace>
  );
}
