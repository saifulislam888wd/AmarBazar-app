'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import adminMenu from '../../../data/sidebar/AdminSidebar.json';
import { managementAPI, staffWorkspaceAPI } from '../../../services/apiService';
import { ArrowRight, ClipboardList, Clock3, FilePlus2, Pencil, Send, ShieldCheck, Trash2, Users } from 'lucide-react';

const findItem = (items, id, parent = null) => {
  for (const item of items) {
    if (item.id === id) return { ...item, parentName: parent?.name || '' };
    const found = item.children && findItem(item.children, id, item);
    if (found) return found;
  }
  return null;
};

const staffMenu = adminMenu.find((item) => item.id === 'AdminStaff');
export const isStaffNavigationItem = (id) => Boolean(staffMenu && findItem(staffMenu.children || [], id));
const rows = (response) => Array.isArray(response?.data?.data) ? response.data.data : Array.isArray(response?.data?.data?.data) ? response.data.data.data : [];
const cleanTitle = (name = '') => name.replace(/^[^\p{L}\p{N}]+/u, '').trim();
const defaultStatuses = (id) => {
  if (/Attendance|CheckIn|LateAbsence/i.test(id)) return ['present', 'absent', 'late', 'on_leave'];
  if (/Payroll|Salary|Commission|Payslip|Bonus/i.test(id)) return ['pending', 'processed', 'paid', 'cancelled'];
  if (/Application|Approval|Request|Leave|Promotion|Resignation/i.test(id)) return ['pending', 'approved', 'rejected'];
  if (/Task|Assignment|Progress/i.test(id)) return ['pending', 'in_progress', 'completed'];
  if (/Recruit|Candidate|Interview|Vacanc|Termination|Exit/i.test(id)) return ['open', 'in_progress', 'approved', 'rejected', 'closed'];
  if (/Announcement|Notice|Message|Meeting/i.test(id)) return ['draft', 'published', 'archived'];
  if (/Role|Permission|Access/i.test(id)) return ['active', 'inactive', 'assigned'];
  if (/Performance|Evaluation|KPI|Report/i.test(id)) return ['draft', 'in_progress', 'completed'];
  return ['open', 'in_progress', 'completed', 'archived'];
};

export default function AdminStaffWorkspacePage({ pageId, navigateTo }) {
  const page = useMemo(() => findItem(adminMenu, pageId), [pageId]);
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ employees: 0, positions: 0, pending: 0 });
  const [form, setForm] = useState({ title: '', employee_id: '', status: 'open', event_date: '', details: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [applicationActionId, setApplicationActionId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const isGroup = Boolean(page?.children?.length);
  const applicationStatus = pageId === 'AdminStaffApproved' ? 'approved' : pageId === 'AdminStaffRejected' ? 'rejected' : 'pending';
  const employeeStatus = pageId === 'AdminStaffActive' ? 'active' : pageId === 'AdminStaffSuspended' ? 'suspended' : '';
  const isApplicationList = ['AdminStaffApproved', 'AdminStaffRejected', 'AdminStaffVerification'].includes(pageId);
  const isEmployeeList = Boolean(employeeStatus);
  const isSessionList = pageId === 'AdminStaffSessions';
  const isGenericList = !isGroup && !isApplicationList && !isEmployeeList && !isSessionList;
  const statuses = useMemo(() => defaultStatuses(pageId), [pageId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isGroup) {
        const [employeeResponse, positionResponse, applicationResponse] = await Promise.all([
          managementAPI.getEmployees(), managementAPI.getEmployeePositions(), managementAPI.getEmployeeApplications(),
        ]);
        setCounts({ employees: rows(employeeResponse).length, positions: rows(positionResponse).length, pending: rows(applicationResponse).length });
      } else if (isApplicationList) {
        setApplications(rows(await managementAPI.getEmployeeApplications(applicationStatus)));
      } else if (isEmployeeList) {
        setEmployees(rows(await managementAPI.getEmployees('', employeeStatus)));
      } else if (isSessionList) {
        setEmployees(rows(await managementAPI.getEmployees()));
      } else {
        const [recordResponse, employeeResponse] = await Promise.all([
          staffWorkspaceAPI.getRecords(pageId), managementAPI.getEmployees(),
        ]);
        setRecords(rows(recordResponse));
        setEmployees(rows(employeeResponse));
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'This staff workspace could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [applicationStatus, employeeStatus, isApplicationList, isEmployeeList, isGroup, isSessionList, pageId]);

  useEffect(() => { load(); }, [load]);

  if (!page) return <p className="rounded-xl bg-white p-6 text-sm text-slate-600">This staff page is not listed in the admin sidebar.</p>;

  const reset = () => { setForm({ title: '', employee_id: '', status: statuses[0], event_date: '', details: '' }); setEditingId(null); };
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = { ...form, module_key: pageId, employee_id: form.employee_id || null, event_date: form.event_date || null };
    try {
      if (editingId) await staffWorkspaceAPI.updateRecord(editingId, payload);
      else await staffWorkspaceAPI.createRecord(payload);
      setNotice(editingId ? 'Staff record updated.' : 'Staff record created.');
      reset();
      await load();
    } catch (requestError) {
      const errors = requestError.response?.data?.errors;
      setError(errors ? Object.values(errors).flat().join(' ') : requestError.response?.data?.message || 'Staff record could not be saved.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (record) => {
    if (!window.confirm(`Delete “${record.title}”?`)) return;
    try { await staffWorkspaceAPI.deleteRecord(record.id); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Record could not be deleted.'); }
  };
  const setEmployeeStatus = async (employee, nextStatus) => {
    try { await managementAPI.updateEmployeeStatus(employee.id, nextStatus); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Staff status could not be updated.'); }
  };
  const handleRejectedApplication = async (application, action) => {
    const prompt = action === 'resubmit'
      ? `${application.name} এর আবেদন আবার অনুমোদনের তালিকায় পাঠাবেন?`
      : `${application.name} এর প্রত্যাখ্যাত আবেদনটি স্থায়ীভাবে মুছে ফেলবেন?`;
    if (!window.confirm(prompt)) return;
    setApplicationActionId(`${action}:${application.id}`);
    setError('');
    setNotice('');
    try {
      if (action === 'resubmit') {
        await managementAPI.resubmitRejectedEmployeeApplication(application.id);
        navigateTo('Adminapprovalrequest');
      } else {
        await managementAPI.deleteRejectedEmployeeApplication(application.id);
        setNotice('প্রত্যাখ্যাত আবেদনটি মুছে ফেলা হয়েছে।');
        await load();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'আবেদনের কাজটি সম্পন্ন করা যায়নি।');
    } finally {
      setApplicationActionId('');
    }
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Officer & Staff Management{page.parentName ? ` · ${cleanTitle(page.parentName)}` : ''}</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{cleanTitle(page.name)}</h1><p className="mt-2 text-sm text-slate-500">Manage the records and tasks for this staff workspace.</p></header>
      {error && <Notice error>{error}</Notice>}{notice && <Notice>{notice}</Notice>}

      {isGroup ? <>
        <div className="grid gap-3 sm:grid-cols-3"><Summary icon={Users} label="Staff accounts" value={loading ? '…' : counts.employees} /><Summary icon={ShieldCheck} label="Ranks / positions" value={loading ? '…' : counts.positions} /><Summary icon={ClipboardList} label="Pending applications" value={loading ? '…' : counts.pending} /></div>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{page.children.map((child) => <button key={child.id} type="button" onClick={() => navigateTo(child.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-sm"><h2 className="font-bold text-slate-900">{cleanTitle(child.name)}</h2><p className="mt-1 text-sm text-slate-500">{child.children?.length ? `${child.children.length} workspaces` : 'Open workspace and manage records.'}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-orange-700">Open page <ArrowRight size={14} /></span></button>)}</section>
      </> : isApplicationList ? <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold">{applicationStatus[0].toUpperCase() + applicationStatus.slice(1)} registration applications</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading applications…</p> : applications.length ? <div className="divide-y">{applications.map((application) => <article key={application.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-semibold text-slate-800">{application.name}</p><p className="mt-1 text-sm text-slate-500">{application.username} · {application.email}</p><p className="mt-1 text-xs text-slate-500">Applied {application.created_at ? new Date(application.created_at).toLocaleDateString() : '—'}</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">{application.status}</span>{pageId === 'AdminStaffRejected' && <><button type="button" disabled={Boolean(applicationActionId)} onClick={() => handleRejectedApplication(application, 'resubmit')} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Send size={14} />{applicationActionId === `resubmit:${application.id}` ? 'পাঠানো হচ্ছে…' : 'Approval request পাঠান'}</button><button type="button" disabled={Boolean(applicationActionId)} onClick={() => handleRejectedApplication(application, 'delete')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"><Trash2 size={14} />{applicationActionId === `delete:${application.id}` ? 'মুছছে…' : 'Delete'}</button></>}</div></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No {applicationStatus} applications.</p>}</section>
        : isEmployeeList ? <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold">{employeeStatus === 'active' ? 'Active staff accounts' : 'Suspended staff accounts'}</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading staff…</p> : employees.length ? <div className="divide-y">{employees.map((employee) => <article key={employee.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-semibold text-slate-800">{employee.name}</p><p className="mt-1 text-sm text-slate-500">{employee.username} · {employee.email} · {employee.employee_position?.title || employee.job_title || 'No rank'}</p><p className="mt-1 text-xs text-slate-500">{employee.staff_status || 'active'}</p></div><button type="button" onClick={() => setEmployeeStatus(employee, employeeStatus === 'active' ? 'suspended' : 'active')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${employeeStatus === 'active' ? 'border border-amber-300 text-amber-800' : 'bg-emerald-600 text-white'}`}>{employeeStatus === 'active' ? 'Suspend account' : 'Reactivate account'}</button></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No {employeeStatus} staff accounts.</p>}</section>
        : isSessionList ? <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold">Staff login activity</h2><p className="mt-1 text-xs text-slate-500">Most recent successful management login recorded per account.</p></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading login activity…</p> : employees.length ? <div className="divide-y">{employees.map((employee) => <article key={employee.id} className="flex items-center justify-between gap-3 p-5"><div><p className="font-semibold text-slate-800">{employee.name}</p><p className="text-sm text-slate-500">{employee.username}</p></div><p className="inline-flex items-center gap-2 text-sm text-slate-600"><Clock3 size={15} />{employee.last_login_at ? new Date(employee.last_login_at).toLocaleString() : 'Never logged in'}</p></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No staff accounts found.</p>}</section>
        : <>
          <form onSubmit={save} className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4"><Field label="Record title"><input required maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputClass} /></Field><Field label="Staff member"><select value={form.employee_id} onChange={(event) => setForm({ ...form, employee_id: event.target.value })} className={inputClass}><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.username}</option>)}</select></Field><Field label="Status"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className={inputClass}>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></Field><Field label="Date"><input type="date" value={form.event_date} onChange={(event) => setForm({ ...form, event_date: event.target.value })} className={inputClass} /></Field><Field label="Details / notes"><textarea rows={3} maxLength={5000} value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} className={inputClass} /></Field><div className="flex gap-2 sm:col-span-2 xl:col-span-4"><button disabled={saving} className={primaryButton}><FilePlus2 size={15} className="mr-1 inline" />{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add record'}</button>{editingId && <button type="button" onClick={reset} className="rounded-lg border px-4 py-2 text-sm font-semibold">Cancel</button>}</div></form>
          <section className="overflow-hidden rounded-2xl border bg-white"><div className="border-b px-5 py-4"><h2 className="font-bold">{cleanTitle(page.name)} list</h2></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading records…</p> : records.length ? <div className="divide-y">{records.map((record) => <article key={record.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="font-semibold text-slate-800">{record.title}</p><p className="mt-1 text-sm text-slate-500">{record.employee?.name || 'Unassigned'} · {record.event_date ? new Date(record.event_date).toLocaleDateString() : 'No date'} · <span className="capitalize">{record.status?.replaceAll('_', ' ')}</span></p>{record.details && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{record.details}</p>}</div><div className="flex gap-2"><button type="button" onClick={() => { setEditingId(record.id); setForm({ title: record.title || '', employee_id: String(record.employee_id || ''), status: record.status || statuses[0], event_date: record.event_date?.slice(0, 10) || '', details: record.details || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`Edit ${record.title}`} className="rounded-lg border p-2"><Pencil size={15} /></button><button type="button" onClick={() => remove(record)} aria-label={`Delete ${record.title}`} className="rounded-lg border border-red-200 p-2 text-red-700"><Trash2 size={15} /></button></div></article>)}</div> : <p className="p-8 text-center text-sm text-slate-500">No records yet. Add the first record above.</p>}</section>
          <p className="text-xs leading-5 text-slate-500">This workspace saves its own records and staff assignment. Configure role permissions from the role and access pages.</p>
        </>}
    </section>
  );
}

function Field({ label, children }) { return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>; }
function Summary({ icon: Icon, label, value }) { return <article className="flex items-center gap-3 rounded-2xl border bg-white p-4"><span className="rounded-xl bg-orange-50 p-2.5 text-orange-700"><Icon size={18} /></span><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="text-2xl font-bold text-slate-900">{value}</p></div></article>; }
function Notice({ children, error = false }) { return <p role={error ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{children}</p>; }
const inputClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm';
const primaryButton = 'rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60';
