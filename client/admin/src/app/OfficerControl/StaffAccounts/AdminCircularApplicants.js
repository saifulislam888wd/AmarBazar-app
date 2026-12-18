'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { managementAPI } from '../../../services/apiService';

const valueOrDash = (value) => value || '—';

export default function AdminCircularApplicants() {
  const [applicants, setApplicants] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    managementAPI.getCircularApplicants()
      .then((response) => setApplicants(Array.isArray(response.data?.data) ? response.data.data : []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'আবেদনকারীদের তালিকা লোড করা যায়নি।'))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return applicants;
    return applicants.filter((person) => [person.applicant_name, person.email, person.phone, person.nid_number, person.applied_position, person.status].some((value) => String(value || '').toLowerCase().includes(query)));
  }, [applicants, search]);

  return <main className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Employee · Circular</p><h1 className="mt-1 text-2xl font-bold text-slate-900">সকল আবেদনকারী</h1><p className="mt-2 text-sm text-slate-500">সার্কুলারে জমা হওয়া আবেদন ও প্রার্থীর সম্পূর্ণ তথ্য।</p></div><div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><Users size={18} className="text-orange-600" />{applicants.length} জন আবেদনকারী</div></header>
    <div className="relative"><Search size={18} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম, ইমেইল, ফোন, পদ বা NID দিয়ে খুঁজুন" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 outline-none focus:border-orange-500" /></div>
    {loading ? <p className="rounded-xl bg-white p-8 text-center text-slate-500">আবেদনকারীদের তথ্য লোড হচ্ছে…</p> : error ? <p role="alert" className="rounded-xl bg-red-50 p-5 text-red-700">{error}</p> : visible.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">কোনো আবেদন পাওয়া যায়নি।</p> : <section className="space-y-4">{visible.map((person) => <article key={person.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><h2 className="text-lg font-bold text-slate-900">{person.applicant_name}</h2><p className="mt-1 text-sm text-slate-500">{valueOrDash(person.applied_position)} · জমা: {person.created_at ? new Date(person.created_at).toLocaleString('bn-BD') : '—'}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold capitalize text-amber-700">{person.status || 'pending'}</span></div>
      <dl className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">{[['ইমেইল', person.email], ['মোবাইল', person.phone], ['NID', person.nid_number], ['জন্ম তারিখ', person.date_of_birth], ['লিঙ্গ', person.gender], ['শিক্ষাগত যোগ্যতা', person.education], ['অভিজ্ঞতা', person.experience_years == null ? '' : `${person.experience_years} বছর`], ['ঠিকানা', person.address], ['দক্ষতা', person.skills]].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-slate-400">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-slate-700">{valueOrDash(value)}</dd></div>)}</dl>
      <div className="mt-4 rounded-lg bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-400">আবেদনকারীর বক্তব্য</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{valueOrDash(person.cover_letter)}</p></div>
      {person.resume_url && <a href={person.resume_url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-orange-700 underline">সিভি / রিজিউম দেখুন</a>}
    </article>)}</section>}
  </main>;
}
