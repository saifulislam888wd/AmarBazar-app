'use client';

import { money, PayrollInput, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminSalaryProcessing() {
  const { data, error, busy, period, setPeriod, process } = usePayrollWorkspace('AdminSalaryProcessing');
  return <PayrollShell pageId="AdminSalaryProcessing" error={error}>
    <section className="flex flex-wrap items-end gap-3 rounded-xl bg-indigo-50 p-4"><PayrollInput label="Payroll month" type="month" value={period} onChange={setPeriod} /><button type="button" onClick={process} disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Processing…' : 'Process payroll'}</button></section>
    <PayrollTable headers={['Period', 'Employees', 'Total net pay', 'Status']} rows={data?.data || data?.latest_runs}>{(run) => <>{payrollCell(String(run.period).slice(0, 7))}{payrollCell(run.items?.length ?? '—')}{payrollCell(money(run.total ?? run.monthly_total))}{payrollCell(run.status)}</>}</PayrollTable>
  </PayrollShell>;
}
