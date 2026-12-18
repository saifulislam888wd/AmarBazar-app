'use client';

import { money, PayrollInput, PayrollSelect, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminSalaryDeductions() {
  const { data, error, busy, period, form, change, save } = usePayrollWorkspace('AdminSalaryDeductions');
  return <PayrollShell pageId="AdminSalaryDeductions" error={error}>
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <PayrollSelect label="Employee" value={form.employee_id} onChange={(value) => change('employee_id', value)} choices={(data?.employees || []).map((employee) => [employee.id, employee.name])} />
      <PayrollSelect label="Deduction category" value={form.type} onChange={(value) => change('type', value)} choices={[
        ['absent_deduction', 'Absent deduction'],
        ['unpaid_leave', 'Unpaid leave'],
        ['salary_advance', 'Salary advance'],
        ['loan_installment', 'Loan installment'],
        ['tax_deduction', 'Tax'],
        ['other_deduction', 'Other deduction'],
      ]} />
      <PayrollInput label="Description" value={form.label} onChange={(value) => change('label', value)} />
      <PayrollInput label="Amount (BDT)" type="number" value={form.amount} onChange={(value) => change('amount', value)} />
      <PayrollInput label="Payroll month" type="month" value={form.period || period} onChange={(value) => change('period', value)} />
      <PayrollInput label="Note" required={false} value={form.note} onChange={(value) => change('note', value)} />
      <div className="flex items-end"><button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Add deduction'}</button></div>
    </form>
    <p className="mt-3 text-xs text-slate-500">Enter actual amounts manually. Attendance, leave, loans, and tax are not connected to automatic source systems.</p>
    <PayrollTable headers={['Employee', 'Type', 'Description', 'Amount', 'Period', 'Status']} rows={data?.data}>{(row) => <>{payrollCell(row.employee_name)}{payrollCell(({ absent_deduction: 'Absent', unpaid_leave: 'Unpaid leave', salary_advance: 'Salary advance', loan_installment: 'Loan installment', tax_deduction: 'Tax', other_deduction: 'Other', deduction: 'Other' })[row.type] || row.type)}{payrollCell(row.label)}{payrollCell(money(row.amount))}{payrollCell(String(row.period).slice(0, 7))}{payrollCell(row.status)}</>}</PayrollTable>
  </PayrollShell>;
}
