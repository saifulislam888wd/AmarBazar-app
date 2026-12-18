'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, KeyRound, UserRound, X } from 'lucide-react';
import { adminSidebarAPI, employeeAuthAPI, managementAPI } from '../../../services/apiService';

const INITIAL_FORM = {
  name: '',
  nid_number: '',
  date_of_birth: '',
  address: '',
  office_layer_id: '',
  employee_position_id: '',
  username: '',
  email: '',
  password: '',
  password_confirmation: '',
};

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

const getApiErrorMessage = (err, fallback) => {
  const validationErrors = err?.response?.data?.errors;
  if (validationErrors && typeof validationErrors === 'object') {
    return Object.values(validationErrors).flat().join(' ');
  }
  return err?.response?.data?.message || fallback;
};

export default function AdminAddEmployee() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [offices, setOffices] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const availablePositions = useMemo(
    () =>
      positions.filter(
        (position) =>
          position.is_active && Number(position.filled_count || 0) < Number(position.slots || 0)
      ),
    [positions]
  );

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const [officeRes, positionRes] = await Promise.all([
          adminSidebarAPI.getAll(),
          managementAPI.getEmployeePositions(),
        ]);
        if (!active) return;
        setOffices(officeRes.data || []);
        setPositions(positionRes.data?.data || []);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'পদ ও দপ্তরের তথ্য লোড করা যায়নি।'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const updateField = useCallback(
    (key) => (event) => {
      const { value } = event.target;
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetForm = useCallback(() => {
    setForm(INITIAL_FORM);
    setError('');
    setSubmitted(false);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.password !== form.password_confirmation) {
      setError('পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।');
      return;
    }

    setSaving(true);
    try {
      await employeeAuthAPI.register(form);
      setSubmitted(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'আবেদন জমা করা যায়নি।'));
    } finally {
      setSaving(false);
    }
  };

  if (submitted) {
    return (
      <main className="grid min-h-[65vh] place-items-center px-4">
        <section className="relative max-w-3xl rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
          <button
            type="button"
            onClick={resetForm}
            aria-label="ফর্ম বন্ধ করে নতুন করে শুরু করুন"
            className="absolute right-3 top-3 rounded-lg p-2 text-emerald-800 transition hover:bg-emerald-100"
          >
            <X size={20} />
          </button>
          <p role="status" className="px-5 text-lg font-semibold leading-8 text-emerald-900">
            আবেদনের ১ কার্য দিবস সময়ের মধ্যে অ্যাকাউন্ট যাচাই ও অনুমোদন হবে এবং সে পর্যন্ত অপেক্ষা করার জন্য বিনীত অনুরোধ করা হল।
          </p>
        </section>
      </main>
    );
  }

  const isSubmitDisabled =
    saving || loading || availablePositions.length === 0 || offices.length === 0;

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">
          Office Control · Employee Admin
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">নতুন কর্মী আবেদন</h1>
        <p className="mt-2 text-sm text-slate-500">
          সব তথ্য এক ফর্মে পূরণ করে অনুমোদনের জন্য জমা দিন।
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <Section icon={UserRound} title="Personal identity">
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Name">
              <input
                required
                maxLength={255}
                autoComplete="name"
                value={form.name}
                onChange={updateField('name')}
                className={INPUT_CLASS}
                placeholder="Full name"

              />
            </Field>

            <Field
              label="National Identity Card (NID) number"
              hint="শুধু সংখ্যা লিখুন।"
            >
              <input
                required
                inputMode="numeric"
                pattern="(?:[0-9]{10}|[0-9]{13}|[0-9]{17})"
                maxLength={17}
                value={form.nid_number}
                onChange={updateField('nid_number')}
                className={INPUT_CLASS}
                placeholder="১০, ১৩ অথবা ১৭ সংখ্যার NID"
              />
            </Field>

            <Field label="date of birth">
              <input
                required
                type="date"
                max={todayStr}
                value={form.date_of_birth}
                onChange={updateField('date_of_birth')}
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="current address">
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={form.address}
                onChange={updateField('address')}
                className={INPUT_CLASS}
                placeholder="বাড়ি, রাস্তা, এলাকা, জেলা"
              />
            </Field>
          </div>
        </Section>

        <Section icon={Building2} title="অফিস / দপ্তরের তথ্য">
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field
              label="অফিস / দপ্তর"
              hint={!loading && offices.length === 0 ? 'আগে Office Structure থেকে অফিস/দপ্তর তৈরি করুন।' : undefined}
            >
              <select
                required
                value={form.office_layer_id}
                onChange={updateField('office_layer_id')}
                className={INPUT_CLASS}
              >
                <option value="">অফিস / দপ্তর নির্বাচন করুন</option>
                {offices.map((office) => (
                  <option key={office.id} value={office.id}>
                    {office.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="পদ / পদবি"
              hint={
                !loading && availablePositions.length === 0
                  ? 'আগে নিয়োগের সুযোগসহ পদ তৈরি করুন।'
                  : undefined
              }
            >
              <select
                required
                value={form.employee_position_id}
                onChange={updateField('employee_position_id')}
                className={INPUT_CLASS}
              >
                <option value="">পদ নির্বাচন করুন</option>
                {availablePositions.map((position) => (
                  <option key={position.id} value={position.id}>
                    {position.title}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {loading && (
            <p className="mt-3 text-sm text-slate-500">অফিস ও পদের তালিকা লোড হচ্ছে…</p>
          )}
        </Section>

        <Section icon={KeyRound} title="ব্যবহারকারীর তথ্য">
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field
              label="ব্যবহারকারীর নাম (User ID)"
              hint="@, ., _ বা - এর অন্তত একটি চিহ্ন থাকতে হবে।"
            >
              <input
                required
                minLength={3}
                maxLength={50}
                pattern="(?=.*[@._-])[A-Za-z0-9@._-]+"
                autoComplete="username"
                value={form.username}
                onChange={updateField('username')}
                className={INPUT_CLASS}
                placeholder="name@example"
              />
            </Field>

            <Field label="ইমেইল">
              <input
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={updateField('email')}
                className={INPUT_CLASS}
                placeholder="name@example.com"
              />
            </Field>

            <Field label="পাসওয়ার্ড">
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={updateField('password')}
                className={INPUT_CLASS}
                placeholder="কমপক্ষে ৮ অক্ষর"
              />
            </Field>

            <Field label="পাসওয়ার্ড নিশ্চিত করুন">
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={form.password_confirmation}
                onChange={updateField('password_confirmation')}
                className={INPUT_CLASS}
                placeholder="একই পাসওয়ার্ড আবার লিখুন"
              />
            </Field>
          </div>
        </Section>

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
          >
            {saving ? 'আবেদন জমা হচ্ছে…' : 'অনুমোদনের জন্য আবেদন জমা দিন'}
          </button>
        </div>
      </form>
    </main>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-lg font-bold text-slate-900">
        <Icon size={19} className="text-orange-600" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      {children}
      {hint && <span className="mt-1.5 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}