'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BriefcaseBusiness, ClipboardList, ExternalLink, Layers3, PackageSearch, RefreshCw,
  UserPlus, Users, UserRoundCheck, UserRoundCog,
} from 'lucide-react';
import { adminSidebarAPI, managementAPI } from '../../../services/apiService';

const recordsFromResponse = (response) => {
  const body = response?.data;
  return Array.isArray(body?.data) ? body.data : Array.isArray(body?.data?.data) ? body.data.data : [];
};

const actions = [
  { href: '/employee/circular-application', title: 'Public circular application', description: 'Share this public application form; anyone can open it in a browser without signing in.', icon: ExternalLink, action: 'Open public application form' },
  { tab: 'AdminAccountSession', title: 'Staff accounts', description: 'Create officer or staff accounts, edit their rank and select their office layer.', icon: UserPlus, action: 'Create or edit accounts' },
  { tab: 'AdminEmployeeApplications', title: 'Registration applications', description: 'Review staff registration requests. Choose the rank and office layer before approval.', icon: UserRoundCheck, action: 'Review applications' },
  { tab: 'Rank', title: 'Ranks & positions', description: 'Create and maintain rank titles such as Officer, Manager, and Executive.', icon: BriefcaseBusiness, action: 'Manage ranks' },
  { tab: 'OfficeLayer', title: 'Office structure', description: 'Manage the office sections shown in the admin workspace.', icon: Layers3, action: 'Configure office structure' },
  { tab: 'AdminOrderAssignments', title: 'Order assignment', description: 'Assign orders to staff whose office layer is Order Management.', icon: ClipboardList, action: 'Distribute order work' },
  { tab: 'AdminProductAssignments', title: 'Product assignment', description: 'Assign products to staff whose office layer is Product Management.', icon: PackageSearch, action: 'Distribute product work' },
];

export default function AdminStaffOverview({ navigateTo }) {
  const [employees, setEmployees] = useState([]);
  const [positions, setPositions] = useState([]);
  const [applications, setApplications] = useState([]);
  const [officeLayers, setOfficeLayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [employeeResponse, positionResponse, applicationResponse, layerResponse] = await Promise.all([
        managementAPI.getEmployees(),
        managementAPI.getEmployeePositions(),
        managementAPI.getEmployeeApplications(),
        adminSidebarAPI.getAll(),
      ]);
      setEmployees(recordsFromResponse(employeeResponse));
      setPositions(recordsFromResponse(positionResponse));
      setApplications(recordsFromResponse(applicationResponse));
      setOfficeLayers(layerResponse.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load the staff management overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOverview(); }, [loadOverview]);

  const orderStaffCount = employees.filter((employee) => employee.employee_type === 'orders').length;
  const productStaffCount = employees.filter((employee) => employee.employee_type === 'products').length;

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Officer & Staff Management</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Manage registration, ranks, office layer permissions, staff accounts, and work distribution from this workspace.</p>
        </div>
        <button type="button" onClick={loadOverview} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-orange-300"><RefreshCw size={15} />Refresh</button>
      </header>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Staff summary">
        <SummaryCard label="Staff accounts" value={employees.length} icon={Users} />
        <SummaryCard label="Pending applications" value={applications.length} icon={UserRoundCheck} />
        <SummaryCard label="Order Management staff" value={orderStaffCount} icon={ClipboardList} />
        <SummaryCard label="Product Management staff" value={productStaffCount} icon={PackageSearch} />
      </section>

      <section>
        <div className="mb-3"><h2 className="text-lg font-bold text-slate-900">Staff administration workflow</h2><p className="mt-1 text-sm text-slate-500">Set up a rank, register or approve the staff member, choose one office layer, then assign work.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {actions.map(({ tab, href, title, description, icon: Icon, action }) => (
            <button key={tab || href} type="button" onClick={() => href ? window.open(href, '_blank', 'noopener,noreferrer') : navigateTo(tab)} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md">
              <span className="inline-flex rounded-xl bg-orange-50 p-2.5 text-orange-700"><Icon size={20} /></span>
              <h3 className="mt-3 font-bold text-slate-900 group-hover:text-orange-700">{title}</h3>
              <p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{description}</p>
              <span className="mt-3 inline-block text-xs font-bold text-orange-700">{action} →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div><h2 className="font-bold text-slate-900">Current staff directory</h2><p className="mt-1 text-xs text-slate-500">Rank and work access are configured separately on each staff account.</p></div>
          <button type="button" onClick={() => navigateTo('AdminAccountSession')} className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700"><UserRoundCog size={15} />Manage accounts</button>
        </div>
        {loading ? <p className="p-6 text-center text-sm text-slate-500">Loading staff…</p> : employees.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">No staff accounts yet. Create an account or review a registration application.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Staff member</th><th className="px-5 py-3">Rank</th><th className="px-5 py-3">Office layer</th><th className="px-5 py-3">Account</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{employees.map((employee) => <tr key={employee.id}>
                <td className="px-5 py-3"><p className="font-semibold text-slate-800">{employee.name}</p><p className="mt-0.5 text-xs text-slate-500">{employee.username || employee.email}</p></td>
                <td className="px-5 py-3 text-slate-700">{employee.employee_position?.title || employee.job_title || 'No rank'}</td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${employee.office_layer_id ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'}`}>{officeLayers.find((layer) => String(layer.id) === String(employee.office_layer_id))?.name || 'Layer required'}</span></td>
                <td className="px-5 py-3 text-slate-600">Active</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && positions.length === 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Create at least one rank before creating or approving staff accounts.</p>}
    </section>
  );
}

function SummaryCard({ label, value, icon: Icon }) {
  return <article className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><span className="rounded-xl bg-slate-100 p-2.5 text-slate-700"><Icon size={19} /></span><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-0.5 text-2xl font-bold text-slate-900">{loadingValue(value)}</p></div></article>;
}

function loadingValue(value) {
  return Number.isFinite(value) ? value : '—';
}
