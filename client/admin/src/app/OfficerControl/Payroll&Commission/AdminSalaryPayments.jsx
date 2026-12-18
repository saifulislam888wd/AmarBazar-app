'use client';

import { money, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminSalaryPayments() {
  const { data, error, busy, verifyRun, approveRun, markPaid } = usePayrollWorkspace('AdminSalaryPayments');
  return <PayrollShell pageId="AdminSalaryPayments" error={error}>
    <p className="text-sm text-slate-600">Workflow: Processed → HR verified → Admin approved → Paid. “Mark paid” records an internal status only; it does not initiate a bank, mobile banking, or cash transfer.</p>
    <PayrollTable headers={['Period', 'Employees', 'Total earnings', 'Deductions', 'Net pay', 'Status', 'HR verified by', 'Admin approved by', 'Action']} rows={data?.data}>{(run) => <>{payrollCell(String(run.period).slice(0, 7))}{payrollCell(run.items?.length ?? '—')}{payrollCell(money(run.total_earnings))}{payrollCell(money(run.total_deductions))}{payrollCell(money(run.total ?? run.monthly_total))}{payrollCell(run.status)}{payrollCell(run.verified_by_name || '—')}{payrollCell(run.approved_by_name || '—')}<td className="space-y-1 px-4 py-3">{run.status === 'processed' && <button type="button" disabled={busy} onClick={() => verifyRun(run.id)} className="block rounded-md bg-amber-600 px-3 py-1.5 text-white disabled:opacity-50">{busy ? 'Updating…' : 'HR verify'}</button>}{run.status === 'verified' && <button type="button" disabled={busy} onClick={() => approveRun(run.id)} className="block rounded-md bg-blue-700 px-3 py-1.5 text-white disabled:opacity-50">{busy ? 'Updating…' : 'Admin approve'}</button>}{run.status === 'approved' && <button type="button" disabled={busy} onClick={() => markPaid(run.id)} className="block rounded-md bg-emerald-600 px-3 py-1.5 text-white disabled:opacity-50">{busy ? 'Updating…' : 'Mark paid'}</button>}</td></>}</PayrollTable>
  </PayrollShell>;
}
