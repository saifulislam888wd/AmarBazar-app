'use client';

import { useEffect, useMemo, useState } from 'react';
import { Building2, Search, UserRound, Users } from 'lucide-react';
import { adminSidebarAPI, managementAPI } from '../../../services/apiService';

const rowsFrom = (response) => Array.isArray(response?.data?.data) ? response.data.data : [];

export default function AdminEmployeeAccountsList({ navigateTo }) {
  const [employees, setEmployees] = useState([]);
  const [offices, setOffices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([managementAPI.getEmployees(), adminSidebarAPI.getAll()])
      .then(([employeeResponse, officeResponse]) => {
        setEmployees(rowsFrom(employeeResponse));
        setOffices(officeResponse.data || []);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'কর্মীদের অ্যাকাউন্ট তালিকা লোড করা যায়নি।'))
      .finally(() => setLoading(false));
  }, []);

  const getOfficeName = (employee) => offices.find((office) => String(office.id) === String(employee.office_layer_id))?.name || 'দপ্তর নির্ধারিত নয়';
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((employee) => [
      employee.name, employee.username, employee.email, employee.nid_number,
      employee.employee_position?.title, employee.job_title,
      offices.find((office) => String(office.id) === String(employee.office_layer_id))?.name,
    ].some((value) => String(value || '').toLowerCase().includes(query)));
  }, [employees, offices, search]);

  return (
    <main className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Office Control · Employee accounts</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Employees Accounts list</h1>
          <p className="mt-2 text-sm text-slate-500">স্টাফ, অফিসার ও কর্মচারীদের সব অনুমোদিত অ্যাকাউন্ট এক জায়গায় দেখুন।</p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 sm:self-auto">
          <Users size={18} className="text-orange-600" />
          <span className="text-sm font-semibold text-slate-700">{loading ? '…' : `${employees.length} টি অ্যাকাউন্ট`}</span>
        </div>
      </header>

      <label className="relative block max-w-lg">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম, User ID, ইমেইল, NID বা পদ দিয়ে খুঁজুন" className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
      </label>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? <p className="p-12 text-center text-sm text-slate-500">অ্যাকাউন্ট লোড হচ্ছে…</p>
          : filteredEmployees.length === 0 ? <p className="p-12 text-center text-sm text-slate-500">{search ? 'এই খোঁজের সঙ্গে কোনো অ্যাকাউন্ট মেলেনি।' : 'এখনো কোনো কর্মী অ্যাকাউন্ট নেই।'}</p>
            : <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">কর্মী</th><th className="px-5 py-3">পদ ও দপ্তর</th><th className="px-5 py-3">পরিচয়</th><th className="px-5 py-3">অ্যাকাউন্ট স্ট্যাটাস</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{filteredEmployees.map((employee) => <tr key={employee.id} className="align-top hover:bg-slate-50/70"><td className="px-5 py-4"><button type="button" onClick={() => navigateTo(`AdminEmployeeHistory-${employee.id}`)} className="text-left font-semibold text-orange-700 hover:underline">{employee.name}</button><p className="mt-1 text-xs text-slate-500">@{employee.username || '—'} · {employee.email || 'ইমেইল নেই'}</p></td><td className="px-5 py-4"><p className="font-medium text-slate-800">{employee.employee_position?.title || employee.job_title || 'পদ নির্ধারিত নয়'}</p><p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><Building2 size={13} />{getOfficeName(employee)}</p></td><td className="px-5 py-4 text-xs leading-5 text-slate-600"><p>NID: {employee.nid_number || '—'}</p><p>জন্ম: {employee.date_of_birth ? new Date(`${employee.date_of_birth}T00:00:00`).toLocaleDateString() : '—'}</p><p className="max-w-xs whitespace-pre-wrap">{employee.address || 'ঠিকানা নেই'}</p></td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${employee.staff_status === 'suspended' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>{employee.staff_status === 'suspended' ? 'Suspended' : 'Active'}</span></td></tr>)}</tbody>
                </table>
              </div>
              <div className="divide-y divide-slate-100 md:hidden">{filteredEmployees.map((employee) => <article key={employee.id} className="space-y-3 p-4"><div className="flex items-start gap-3"><span className="rounded-xl bg-orange-50 p-2 text-orange-700"><UserRound size={18} /></span><div className="min-w-0 flex-1"><button type="button" onClick={() => navigateTo(`AdminEmployeeHistory-${employee.id}`)} className="text-left font-semibold text-orange-700 hover:underline">{employee.name}</button><p className="break-all text-xs text-slate-500">@{employee.username || '—'} · {employee.email || 'ইমেইল নেই'}</p></div><span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800">{employee.staff_status === 'suspended' ? 'Suspended' : 'Active'}</span></div><p className="text-sm text-slate-700">{employee.employee_position?.title || employee.job_title || 'পদ নির্ধারিত নয়'} · {getOfficeName(employee)}</p><p className="text-xs leading-5 text-slate-500">NID: {employee.nid_number || '—'} · জন্ম: {employee.date_of_birth ? new Date(`${employee.date_of_birth}T00:00:00`).toLocaleDateString() : '—'}</p><p className="whitespace-pre-wrap text-xs text-slate-500">{employee.address || 'ঠিকানা নেই'}</p></article>)}</div>
            </>}
      </section>
      {!loading && search && <p className="text-xs text-slate-500">{filteredEmployees.length} / {employees.length} টি অ্যাকাউন্ট দেখানো হচ্ছে</p>}
    </main>
  );
}
