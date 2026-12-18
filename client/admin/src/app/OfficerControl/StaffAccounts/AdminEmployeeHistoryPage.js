'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, CalendarDays, FileText, UserRound } from 'lucide-react';
import { adminSidebarAPI, managementAPI, staffWorkspaceAPI } from '../../../services/apiService';

const rowsFrom = (response) => Array.isArray(response?.data?.data) ? response.data.data : [];
const displayDate = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString() : '—';

export default function AdminEmployeeHistoryPage({ employeeId, navigateTo }) {
  const [employees, setEmployees] = useState([]);
  const [offices, setOffices] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      managementAPI.getEmployees(),
      adminSidebarAPI.getAll(),
      staffWorkspaceAPI.getRecords('AdminEmployeeDocuments'),
    ])
      .then(([employeeResponse, officeResponse, documentResponse]) => {
        setEmployees(rowsFrom(employeeResponse));
        setOffices(officeResponse.data || []);
        setDocuments(rowsFrom(documentResponse));
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'কর্মীর তথ্য লোড করা যায়নি।'))
      .finally(() => setLoading(false));
  }, []);

  const employee = employees.find((item) => String(item.id) === String(employeeId));
  const employeeDocuments = useMemo(() => documents.filter((document) => String(document.employee_id) === String(employeeId)), [documents, employeeId]);
  const officeName = offices.find((office) => String(office.id) === String(employee?.office_layer_id))?.name || 'দপ্তর নির্ধারিত নয়';
  const profileImage = employee?.profile_image || employee?.profile_photo || employee?.avatar || employee?.photo_url || employee?.profilePic;
  const initials = (employee?.name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <button type="button" onClick={() => navigateTo('AdminEmployeeManagement')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft size={16} /> কর্মী তালিকায় ফিরুন</button>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading ? <p className="rounded-2xl border bg-white p-12 text-center text-sm text-slate-500">কর্মীর তথ্য লোড হচ্ছে…</p>
        : !employee ? <p className="rounded-2xl border bg-white p-12 text-center text-sm text-slate-500">এই কর্মীর অ্যাকাউন্ট পাওয়া যায়নি।</p>
          : <>
            <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <div className="grid h-40 w-40 shrink-0 place-items-center overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-orange-100 via-amber-50 to-orange-200 text-5xl font-extrabold tracking-wide text-orange-700 shadow-lg ring-1 ring-orange-200 sm:h-48 sm:w-48 sm:rounded-[2rem] sm:text-6xl" aria-label={`${employee.name} profile picture`}>
                  {profileImage && !imageFailed ? <img src={profileImage} alt={`${employee.name} profile`} onError={() => setImageFailed(true)} className="h-full w-full object-cover" /> : initials}
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Employee History</p>
                  <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{employee.name}</h1>
                  <p className="mt-2 text-sm text-slate-500">@{employee.username || '—'} · {employee.email || 'ইমেইল নেই'}</p>
                  <p className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{employee.staff_status === 'suspended' ? 'Suspended' : 'Active'}</p>
                </div>
              </div>
            </header>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><UserRound size={19} className="text-orange-600" /> বায়োডাটা ও ব্যক্তিগত তথ্য</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Info label="পূর্ণ নাম" value={employee.name} />
                <Info label="NID নম্বর" value={employee.nid_number} />
                <Info label="জন্মতারিখ" value={displayDate(employee.date_of_birth)} />
                <Info label="User ID" value={employee.username} />
                <Info label="ইমেইল" value={employee.email} />
                <Info label="ফোন" value={employee.phone} />
                <Info label="বর্তমান ঠিকানা" value={employee.address} wide />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><BriefcaseBusiness size={19} className="text-orange-600" /> চাকরি ও অ্যাকাউন্টের তথ্য</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Info label="পদ / পদবি" value={employee.employee_position?.title || employee.job_title} />
                <Info label="অফিস / দপ্তর" value={officeName} />
                <Info label="কর্মীর ধরন" value={employee.employee_type || '—'} />
                <Info label="অ্যাকাউন্ট স্ট্যাটাস" value={employee.staff_status === 'suspended' ? 'Suspended' : 'Active'} />
                <Info label="অ্যাকাউন্ট তৈরির তারিখ" value={displayDate(employee.created_at)} />
                <Info label="সর্বশেষ লগইন" value={employee.last_login_at ? new Date(employee.last_login_at).toLocaleString() : 'এখনো লগইন করেননি'} />
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5 sm:p-6"><h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><FileText size={19} className="text-orange-600" /> কর্মীর ডকুমেন্ট</h2><p className="mt-1 text-sm text-slate-500">Employee Documents workspace-এ এই কর্মীর নামে সংরক্ষিত নথি ও নোট।</p></div>
              {employeeDocuments.length ? <div className="divide-y divide-slate-100">{employeeDocuments.map((document) => <article key={document.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-semibold text-slate-900">{document.title}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{document.status || 'সংরক্ষিত'}</span></div><p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={13} />{displayDate(document.event_date)}</p>{document.details && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{document.details}</p>}</article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">এই কর্মীর জন্য এখনো কোনো document record যোগ করা হয়নি।</p>}
            </section>
          </>}
    </main>
  );
}

function Info({ label, value, wide = false }) {
  return <div className={`rounded-xl bg-slate-50 p-4 ${wide ? 'sm:col-span-2 lg:col-span-3' : ''}`}><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-slate-900">{value || '—'}</p></div>;
}
