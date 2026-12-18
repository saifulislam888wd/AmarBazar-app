'use client';

import { money, PayrollInput, PayrollSelect, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminBonusAllowances() {
  const { data, error, busy, period, form, change, save } = usePayrollWorkspace('AdminBonusAllowances');
  return <PayrollShell pageId="AdminBonusAllowances" error={error}>
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <PayrollSelect label="Employee" value={form.employee_id} onChange={(value) => change('employee_id', value)} choices={(data?.employees || []).map((employee) => [employee.id, employee.name])} />
      <PayrollSelect label="Adjustment type" value={form.type} onChange={(value) => change('type', value)} choices={ [['bonus', 'Bonus / incentive'], ['allowance', 'Allowance'], ['overtime', 'Overtime']] } />
      <PayrollInput label="Description" value={form.label} onChange={(value) => change('label', value)} />
      <PayrollInput label="Amount (BDT)" type="number" value={form.amount} onChange={(value) => change('amount', value)} />
      <PayrollInput label="Payroll month" type="month" value={form.period || period} onChange={(value) => change('period', value)} />
      <PayrollInput label="Note" required={false} value={form.note} onChange={(value) => change('note', value)} />
      <div className="flex items-end"><button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Add earning'}</button></div>
    </form>
    <PayrollTable headers={['Employee', 'Type', 'Description', 'Amount', 'Period', 'Status']} rows={data?.data}>{(row) => <>{payrollCell(row.employee_name)}{payrollCell(row.type)}{payrollCell(row.label)}{payrollCell(money(row.amount))}{payrollCell(String(row.period).slice(0, 7))}{payrollCell(row.status)}</>}</PayrollTable>
  </PayrollShell>;
}
