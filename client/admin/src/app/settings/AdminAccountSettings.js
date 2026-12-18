'use client';

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { managementAPI } from '../../services/apiService';

export default function AdminAccountSettings() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    username: user?.username || '',
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { data } = await managementAPI.updateAdminAccount(form);
      updateUser({ username: data.user.username });
      setForm({
        username: data.user.username || '',
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
      });
      setNotice(data.message || 'Account settings আপডেট হয়েছে।');
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors
        ? Object.values(validationErrors).flat().join(' ')
        : requestError.response?.data?.message || 'Account settings আপডেট করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'mt-1.5 w-full rounded-lg border border-slate-300 p-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

  return (
    <section className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Admin account settings</h1>
        <p className="mt-1 text-sm text-slate-500">নিজের User ID পরিবর্তন করুন এবং প্রয়োজন হলে নতুন password সেট করুন।</p>
      </header>

      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="block text-sm font-medium text-slate-700">
          Admin User ID
          <input
            required
            minLength={3}
            maxLength={50}
            pattern="[A-Za-z0-9_-]+"
            autoComplete="username"
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            className={inputClass}
          />
          <span className="mt-1 block text-xs text-slate-500">৩-৫০ অক্ষর; ইংরেজি অক্ষর, সংখ্যা, underscore বা hyphen ব্যবহার করুন।</span>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          বর্তমান password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={form.current_password}
            onChange={(event) => setForm({ ...form, current_password: event.target.value })}
            className={inputClass}
          />
        </label>

        <div className="border-t border-slate-100 pt-4">
          <p className="text-sm font-semibold text-slate-700">Password পরিবর্তন (ঐচ্ছিক)</p>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            নতুন password
            <input
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={form.new_password}
              onChange={(event) => setForm({ ...form, new_password: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            নতুন password নিশ্চিত করুন
            <input
              type="password"
              autoComplete="new-password"
              value={form.new_password_confirmation}
              onChange={(event) => setForm({ ...form, new_password_confirmation: event.target.value })}
              className={inputClass}
            />
          </label>
        </div>

        <button type="submit" disabled={saving} className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? 'সংরক্ষণ হচ্ছে…' : 'পরিবর্তন সংরক্ষণ'}
        </button>
      </form>
    </section>
  );
}
