'use client';

import { PayrollInput, PayrollSelect, PayrollShell, PayrollTable, payrollAction, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminCommissionManagement() {
  const { data, error, busy, form, editId, change, save, remove, startEdit } = usePayrollWorkspace('AdminCommissionManagement');
  return <PayrollShell pageId="AdminCommissionManagement" error={error}>
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <PayrollInput label="Rule name" value={form.name} onChange={(value) => change('name', value)} />
      <PayrollSelect label="Office layer" value={form.employee_type} onChange={(value) => change('employee_type', value)} choices={ [['products', 'Product Management'], ['orders', 'Order Management'], ['both', 'Both']] } required={false} />
      <PayrollInput label="Commission rate (%)" type="number" value={form.rate_percent} onChange={(value) => change('rate_percent', value)} />
      <div className="flex items-end"><button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : editId ? 'Update rule' : 'Save rule'}</button></div>
    </form>
    <PayrollTable headers={['Rule', 'Office layer', 'Rate', 'Status', 'Actions']} rows={data?.data}>{(row) => <>{payrollCell(row.name)}{payrollCell(row.employee_type || 'All staff')}{payrollCell(`${row.rate_percent}%`)}{payrollCell(row.is_active ? 'Active' : 'Inactive')}{payrollAction(row, startEdit, remove)}</>}</PayrollTable>
  </PayrollShell>;
}
