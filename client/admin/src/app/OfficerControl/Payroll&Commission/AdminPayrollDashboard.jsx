'use client';

import { money, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminPayrollDashboard() {
  const { data, error } = usePayrollWorkspace('AdminPayrollDashboard');
  const runs = data?.data || data?.latest_runs || [];
  return <PayrollShell pageId="AdminPayrollDashboard" error={error}>
    <div className="grid gap-3 sm:grid-cols-3">{[['Active salary assignments', data?.employee_count], ['Pending adjustments', data?.pending_adjustments], ['Current month payroll', money(data?.monthly_total)]].map(([label, value]) => <article key={label} className="rounded-xl border p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-xl font-bold">{value ?? '—'}</p></article>)}</div>
    <PayrollTable headers={['Period', 'Employees', 'Total net pay', 'Status']} rows={runs}>{(run) => <>{payrollCell(String(run.period).slice(0, 7))}{payrollCell(run.items?.length ?? '—')}{payrollCell(money(run.total ?? run.monthly_total))}{payrollCell(run.status)}</>}</PayrollTable>
  </PayrollShell>;
}
