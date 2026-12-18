'use client';

import { money, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminPayrollReports() {
  const { data, error } = usePayrollWorkspace('AdminPayrollReports');
  return <PayrollShell pageId="AdminPayrollReports" error={error}>
    <PayrollTable headers={['Period', 'Employees', 'Total net pay', 'Status']} rows={data?.data}>{(run) => <>{payrollCell(String(run.period).slice(0, 7))}{payrollCell(run.items?.length ?? '—')}{payrollCell(money(run.total ?? run.monthly_total))}{payrollCell(run.status)}</>}</PayrollTable>
  </PayrollShell>;
}
