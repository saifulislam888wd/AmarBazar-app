'use client';

import { useCallback, useEffect, useState } from 'react';
import { managementAPI } from '../../../services/apiService';

export const payrollPages = {
  AdminPayrollDashboard: ['Payroll Dashboard', 'Overview of payroll activity and recent runs.'],
  AdminSalaryStructure: ['Salary Structure', 'Define reusable salary plans for staff.'],
  AdminEmployeeSalary: ['Employee Salary', 'Assign salary structures and apply employee-specific promotions without changing shared salary plans.'],
  AdminCommissionManagement: ['Commission Management', 'Set commission rates used when monthly payroll is processed.'],
  AdminBonusAllowances: ['Earnings & Overtime', 'Manually record bonus, allowance, and overtime amounts for a payroll period.'],
  AdminSalaryDeductions: ['Salary Deductions', 'Manually record absence, unpaid leave, advance, loan, tax, and other deductions.'],
  AdminSalaryProcessing: ['Salary Processing', 'Calculate monthly earnings, deductions, commission, and net pay.'],
  AdminSalaryPayments: ['Payroll Verification & History', 'Follow the processed → HR verified → admin approved → paid workflow. Payment is recorded internally only.'],
  AdminPayslips: ['Payslips', 'Review and print detailed employee payslips and salary history.'],
  AdminPayrollReports: ['Payroll Reports', 'Review payroll totals grouped by monthly run.'],
};

export const money = (amount) => new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 2 }).format(Number(amount || 0));
export const todayMonth = () => new Date().toISOString().slice(0, 7);

export function usePayrollWorkspace(pageId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [period, setPeriod] = useState(todayMonth());
  const [form, setForm] = useState({});
  const [editId, setEditId] = useState(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let current = true;
    const load = async () => {
      setError('');
      try {
        let response;
        if (pageId === 'AdminPayrollDashboard') response = await managementAPI.getPayrollDashboard();
        else if (pageId === 'AdminSalaryStructure') response = await managementAPI.getPayrollStructures();
        else if (pageId === 'AdminEmployeeSalary') response = await managementAPI.getPayrollEmployees();
        else if (pageId === 'AdminCommissionManagement') response = await managementAPI.getPayrollCommissionRules();
        else if (['AdminBonusAllowances', 'AdminSalaryDeductions'].includes(pageId)) response = await managementAPI.getPayrollAdjustments(pageId === 'AdminSalaryDeductions' ? 'deduction' : 'earning');
        else response = await managementAPI.getPayrollRuns();
        if (current) setData(response.data);
      } catch (requestError) {
        if (current) setError(requestError.response?.data?.message || 'Could not load payroll data. Please check the API connection.');
      }
    };
    load();
    return () => { current = false; };
  }, [pageId, revision]);

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const resetForm = () => { setForm({}); setEditId(null); };
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (pageId === 'AdminSalaryStructure') await managementAPI.savePayrollStructure(form, editId);
      else if (pageId === 'AdminEmployeeSalary') await managementAPI.assignEmployeeSalary(form);
      else if (pageId === 'AdminCommissionManagement') await managementAPI.savePayrollCommissionRule(form, editId);
      else await managementAPI.createPayrollAdjustment({ ...form, period: `${form.period || period}-01` });
      resetForm(); refresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || Object.values(requestError.response?.data?.errors || {})[0]?.[0] || 'Could not save this record.');
    } finally { setBusy(false); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await (pageId === 'AdminSalaryStructure' ? managementAPI.deletePayrollStructure(id) : managementAPI.deletePayrollCommissionRule(id));
      refresh();
    } catch (requestError) { setError(requestError.response?.data?.message || 'Delete failed.'); }
  };
  const process = async () => {
    setBusy(true); setError('');
    try { await managementAPI.processPayroll(`${period}-01`); refresh(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Payroll processing failed.'); }
    finally { setBusy(false); }
  };
  const markPaid = async (runId) => {
    setBusy(true); setError('');
    try { await managementAPI.markPayrollRunPaid(runId); refresh(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Payment update failed.'); }
    finally { setBusy(false); }
  };
  const verifyRun = async (runId) => {
    setBusy(true); setError('');
    try { await managementAPI.verifyPayrollRun(runId); refresh(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Payroll verification failed.'); }
    finally { setBusy(false); }
  };
  const approveRun = async (runId) => {
    setBusy(true); setError('');
    try { await managementAPI.approvePayrollRun(runId); refresh(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Payroll approval failed.'); }
    finally { setBusy(false); }
  };
  const startEdit = (row) => {
    setEditId(row.id);
    setForm({
      name: row.name,
      office_layer_id: row.office_layer_id || '',
      office_layer_ids: Array.isArray(row.office_layer_ids)
        ? row.office_layer_ids.map(String)
        : row.office_layer_id ? [String(row.office_layer_id)] : [],
      employee_position_id: row.employee_position_id ? String(row.employee_position_id) : '',
      base_salary: row.base_salary,
      house_rent: row.house_rent ?? '',
      medical_allowance: row.medical_allowance ?? '',
      conveyance_allowance: row.conveyance_allowance ?? '',
      bonus_cap: row.bonus_cap ?? '',
      effective_from: row.effective_from,
      is_active: Boolean(row.is_active),
      rate_percent: row.rate_percent,
    });
  };
  return { data, error, setError, busy, period, setPeriod, form, editId, change, resetForm, save, remove, process, verifyRun, approveRun, markPaid, startEdit };
}

export function PayrollShell({ pageId, error, children }) {
  const [title, description] = payrollPages[pageId] || payrollPages.AdminPayrollDashboard;
  return <main className="space-y-5 rounded-2xl bg-white p-5 md:p-7"><header><p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Payroll & Commission</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></header>{error && <div role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}{children}</main>;
}

export function PayrollInput({ label, value, onChange, type = 'text', required = true, min, max, step, placeholder }) {
  return <label className="grid gap-1 text-sm text-slate-600">{label}<input required={required} type={type} min={min} max={max} step={step} placeholder={placeholder} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label>;
}

export function PayrollSelect({ label, value, onChange, choices, required = true }) {
  return <label className="grid gap-1 text-sm text-slate-600">{label}<select required={required} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900"><option value="">Select</option>{choices.map(([optionValue, text]) => <option key={optionValue} value={optionValue}>{text}</option>)}</select></label>;
}

export function PayrollTable({ headers, rows, children }) {
  return <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr>{headers.map((header) => <th className="px-4 py-3 font-semibold" key={header}>{header}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows?.length ? rows.map((row) => <tr key={row.id || row.employee_id}>{children(row)}</tr>) : <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-slate-500">No records found.</td></tr>}</tbody></table></div>;
}

export const payrollCell = (value) => <td className="px-4 py-3 text-slate-700">{value ?? '—'}</td>;
export const payrollAction = (row, startEdit, remove) => <td className="space-x-3 px-4 py-3"><button type="button" onClick={() => startEdit(row)} className="font-medium text-blue-700">Edit</button><button type="button" onClick={() => remove(row.id)} className="font-medium text-rose-600">Delete</button></td>;
