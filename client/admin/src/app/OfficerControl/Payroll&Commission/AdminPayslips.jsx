'use client';

import { useEffect, useState } from 'react';
import { money, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

export default function AdminPayslips() {
  const { data, error } = usePayrollWorkspace('AdminPayslips');
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const rows = (data?.data || []).flatMap((run) => (run.items || []).map((item) => ({ ...item, period: run.period })));
  useEffect(() => {
    if (!selectedPayslip) return;
    window.print();
    setSelectedPayslip(null);
  }, [selectedPayslip]);

  return <PayrollShell pageId="AdminPayslips" error={error}>
    <PayrollTable headers={['Period', 'Employee', 'Basic salary', 'Commission', 'Bonus', 'Allowances', 'Overtime', 'Absent', 'Unpaid leave', 'Advance', 'Loan', 'Tax', 'Other deduction', 'Total earnings', 'Total deductions', 'Net pay', 'Status', 'Payslip']} rows={rows}>{(row) => <>{payrollCell(String(row.period).slice(0, 7))}{payrollCell(row.employee_name)}{payrollCell(money(row.base_salary))}{payrollCell(money(row.commission))}{payrollCell(money(row.bonus))}{payrollCell(money(row.allowance))}{payrollCell(money(row.overtime))}{payrollCell(money(row.absent_deduction))}{payrollCell(money(row.unpaid_leave_deduction))}{payrollCell(money(row.salary_advance))}{payrollCell(money(row.loan_installment))}{payrollCell(money(row.tax_deduction))}{payrollCell(money(row.other_deduction ?? row.deductions))}{payrollCell(money(row.total_earnings ?? Number(row.base_salary) + Number(row.commission) + Number(row.bonus) + Number(row.allowance)))}{payrollCell(money(row.deductions))}{payrollCell(money(row.net_pay))}{payrollCell(row.payment_status)}<td className="px-4 py-3"><button type="button" onClick={() => setSelectedPayslip(row)} className="font-medium text-indigo-700">Generate / Print</button></td></>}</PayrollTable>
    {selectedPayslip && <article id="payroll-payslip" className="hidden print:block">
      <h1 className="text-2xl font-bold">AmarBazar Employee Payslip</h1>
      <p className="mt-4"><strong>Employee:</strong> {selectedPayslip.employee_name}</p>
      <p><strong>Payroll period:</strong> {String(selectedPayslip.period).slice(0, 7)}</p>
      <p><strong>Payment status:</strong> {selectedPayslip.payment_status}</p>
      <h2 className="mt-6 font-bold">Earnings</h2>
      <dl className="mt-2 grid grid-cols-2 gap-2">
        <dt>Basic salary</dt><dd>{money(selectedPayslip.base_salary)}</dd>
        <dt>Commission / incentive</dt><dd>{money(selectedPayslip.commission)}</dd>
        <dt>Bonus</dt><dd>{money(selectedPayslip.bonus)}</dd>
        <dt>Allowances</dt><dd>{money(selectedPayslip.allowance)}</dd>
        <dt>Overtime</dt><dd>{money(selectedPayslip.overtime)}</dd>
        <dt className="font-bold">Total earnings</dt><dd className="font-bold">{money(selectedPayslip.total_earnings)}</dd>
      </dl>
      <h2 className="mt-6 font-bold">Deductions</h2>
      <dl className="mt-2 grid grid-cols-2 gap-2">
        <dt>Absence</dt><dd>{money(selectedPayslip.absent_deduction)}</dd>
        <dt>Unpaid leave</dt><dd>{money(selectedPayslip.unpaid_leave_deduction)}</dd>
        <dt>Salary advance</dt><dd>{money(selectedPayslip.salary_advance)}</dd>
        <dt>Loan installment</dt><dd>{money(selectedPayslip.loan_installment)}</dd>
        <dt>Tax</dt><dd>{money(selectedPayslip.tax_deduction)}</dd>
        <dt>Other deduction</dt><dd>{money(selectedPayslip.other_deduction ?? selectedPayslip.deductions)}</dd>
        <dt className="font-bold">Total deductions</dt><dd className="font-bold">{money(selectedPayslip.deductions)}</dd>
      </dl>
      <p className="mt-6 border-t pt-4 text-xl font-bold">Net payable: {money(selectedPayslip.net_pay)}</p>
    </article>}
  </PayrollShell>;
}
