// /src/app/Admin/OfficerControl/Payroll&Commission/AdminEmployeeSalary.jsx

'use client';

import { useMemo, useState } from 'react';
import { managementAPI } from '../../../services/apiService';
import { money, PayrollInput, PayrollSelect, PayrollShell, PayrollTable, payrollCell, usePayrollWorkspace } from './PayrollShared';

const localToday = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export default function AdminEmployeeSalary() {
  const { data, error, setError, busy, form, change, save, refresh } = usePayrollWorkspace('AdminEmployeeSalary');
  const [promotionEmployeeId, setPromotionEmployeeId] = useState('');
  const [promotionPercent, setPromotionPercent] = useState('');
  const [promotionDate, setPromotionDate] = useState(localToday);
  const [promotionBusy, setPromotionBusy] = useState(false);
  const activeAssignments = useMemo(
    () => (data?.assignments || []).filter((assignment) => assignment.is_active),
    [data?.assignments]
  );
  const selectedAssignment = activeAssignments.find(
    (assignment) => String(assignment.employee_id) === String(promotionEmployeeId)
  );
  const projectedSalary = selectedAssignment && Number(promotionPercent) > 0
    ? Number(selectedAssignment.current_salary) * (1 + Number(promotionPercent) / 100)
    : null;

  const applyPromotion = async (event) => {
    event.preventDefault();
    if (!selectedAssignment) {
      setError('Select an employee with an active salary assignment.');
      return;
    }
    if (!window.confirm(`Apply a ${promotionPercent}% base salary increase to ${selectedAssignment.employee_name}?`)) {
      return;
    }

    setPromotionBusy(true);
    setError('');
    try {
      const response = await managementAPI.promoteEmployeeSalary({
        employee_id: promotionEmployeeId,
        increase_percent: promotionPercent,
        effective_from: promotionDate,
      });
      window.alert(
        `${selectedAssignment.employee_name}'s base salary was updated from ${money(response.data.data.previous_salary)} to ${money(response.data.data.new_salary)}.`
      );
      setPromotionPercent('');
      refresh();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
        Object.values(requestError.response?.data?.errors || {})[0]?.[0] ||
        'Could not apply this promotion.'
      );
    } finally {
      setPromotionBusy(false);
    }
  };

  return <PayrollShell pageId="AdminEmployeeSalary" error={error}>
    <form onSubmit={save} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <PayrollSelect label="Employee" value={form.employee_id} onChange={(value) => change('employee_id', value)} choices={(data?.employees || []).map((employee) => [employee.id, `${employee.name} · ${employee.employee_type || '—'}`])} />
      <PayrollSelect label="Salary structure" value={form.salary_structure_id} onChange={(value) => change('salary_structure_id', value)} choices={(data?.structures || []).map((structure) => [structure.id, structure.name])} />
      <PayrollInput label="Salary override (BDT)" type="number" required={false} value={form.base_salary} onChange={(value) => change('base_salary', value)} />
      <PayrollInput label="Effective from" type="date" value={form.effective_from} onChange={(value) => change('effective_from', value)} />
      <div className="flex items-end"><button disabled={busy || promotionBusy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Assign salary'}</button></div>
    </form>
    <form onSubmit={applyPromotion} className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2 lg:col-span-4">
        <h2 className="font-semibold text-slate-900">Employee-specific promotion</h2>
        <p className="mt-1 text-sm text-slate-600">This increases only the selected employee’s base salary. The shared salary structure remains unchanged.</p>
      </div>
      <PayrollSelect
        label="Employee"
        value={promotionEmployeeId}
        onChange={setPromotionEmployeeId}
        choices={activeAssignments.map((assignment) => [
          assignment.employee_id,
          `${assignment.employee_name} · ${money(assignment.current_salary)}`,
        ])}
      />
      <PayrollInput
        label="Increase (%)"
        type="number"
        min="0.01"
        max="100"
        step="0.01"
        value={promotionPercent}
        onChange={setPromotionPercent}
      />
      <PayrollInput
        label="Effective from"
        type="date"
        value={promotionDate}
        onChange={setPromotionDate}
      />
      <div className="flex flex-col justify-end gap-2">
        {projectedSalary !== null && (
          <span className="text-sm font-medium text-emerald-800">
            New base salary: {money(projectedSalary)}
          </span>
        )}
        <button
          type="submit"
          disabled={busy || promotionBusy || !selectedAssignment || !promotionPercent || !promotionDate}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50"
        >
          {promotionBusy ? 'Applying…' : 'Apply promotion'}
        </button>
      </div>
    </form>
    <PayrollTable headers={['Employee', 'Email', 'Office layer', 'Job title', 'Assigned structure', 'Current base salary', 'Effective from']} rows={data?.assignments}>{(row) => <>{payrollCell(row.employee_name)}{payrollCell(row.email)}{payrollCell(row.employee_type)}{payrollCell(row.job_title)}{payrollCell(row.structure_name)}{payrollCell(money(row.current_salary))}{payrollCell(row.effective_from)}</>}</PayrollTable>
  </PayrollShell>;
}
