'use client';

import { useState } from 'react';
import { circularApplicationAPI } from '../../../services/apiService';

const initialForm = {
  applicant_name: '', email: '', phone: '', nid_number: '', date_of_birth: '', gender: '', address: '',
  applied_position: '', education: '', experience_years: '', skills: '', resume_url: '', cover_letter: '',
};

const fields = [
  ['applicant_name', 'পূর্ণ নাম', 'text', true], ['email', 'ইমেইল', 'email', true], ['phone', 'মোবাইল নম্বর', 'tel', true],
  ['nid_number', 'জাতীয় পরিচয়পত্র নম্বর', 'text'], ['date_of_birth', 'জন্ম তারিখ', 'date'], ['gender', 'লিঙ্গ', 'text'],
  ['applied_position', 'যে পদের জন্য আবেদন', 'text', true], ['education', 'সর্বোচ্চ শিক্ষাগত যোগ্যতা', 'text', true],
  ['experience_years', 'অভিজ্ঞতা (বছর)', 'number'], ['resume_url', 'সিভি / রিজিউম লিংক', 'url'],
];

export default function CircularApplicationForm() {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true); setError('');
    try {
      await circularApplicationAPI.submit({ ...form, experience_years: form.experience_years || null });
      setSubmitted(true);
      setForm(initialForm);
    } catch (requestError) {
      const validation = requestError.response?.data?.errors;
      setError(validation ? Object.values(validation).flat().join(' ') : requestError.response?.data?.message || 'আবেদন জমা হয়নি। আবার চেষ্টা করুন।');
    } finally { setSubmitting(false); }
  };

  if (submitted) return <main className="mx-auto max-w-3xl rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
    <h1 className="text-2xl font-bold text-emerald-900">আবেদন সফলভাবে জমা হয়েছে</h1>
    <p className="mt-3 text-emerald-800">আবেদনের ১ কার্যদিবসের মধ্যে যাচাই করা হবে। অনুগ্রহ করে অপেক্ষা করুন।</p>
    <button type="button" onClick={() => setSubmitted(false)} className="mt-6 rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white">নতুন আবেদন করুন</button>
  </main>;

  return <main className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <header className="mb-7"><p className="text-sm font-semibold text-orange-600">কর্মী নিয়োগ</p><h1 className="mt-1 text-2xl font-bold text-slate-900">সার্কুলার আবেদন ফরম</h1><p className="mt-2 text-sm text-slate-500">সঠিক তথ্য দিয়ে আবেদনটি পূরণ করুন। তারকা চিহ্নিত ঘরগুলো আবশ্যক।</p></header>
    {error && <div role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      {fields.map(([name, label, type, required]) => <label key={name} className="grid gap-1.5 text-sm font-medium text-slate-700">{label}{required && ' *'}
        <input name={name} type={type} value={form[name]} onChange={change} required={required} min={type === 'number' ? 0 : undefined} max={type === 'number' ? 60 : undefined} className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
      </label>)}
      <label className="grid gap-1.5 text-sm font-medium text-slate-700 sm:col-span-2">বর্তমান ঠিকানা<textarea name="address" rows={2} value={form.address} onChange={change} className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500" /></label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700 sm:col-span-2">দক্ষতা<textarea name="skills" rows={2} value={form.skills} onChange={change} placeholder="কমা দিয়ে দক্ষতাগুলো লিখুন" className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500" /></label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700 sm:col-span-2">আবেদন / নিজের সম্পর্কে লিখুন *<textarea name="cover_letter" rows={5} required maxLength={5000} value={form.cover_letter} onChange={change} className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500" /></label>
      <div className="sm:col-span-2"><button disabled={submitting} className="rounded-lg bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-60">{submitting ? 'জমা হচ্ছে…' : 'আবেদন জমা দিন'}</button></div>
    </form>
  </main>;
}
