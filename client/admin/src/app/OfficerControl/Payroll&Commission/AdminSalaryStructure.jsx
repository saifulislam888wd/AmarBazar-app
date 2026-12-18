// src/app/Admin/OfficerControl/Payroll&Commission/AdminSalaryStructure.jsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { adminSidebarAPI, managementAPI } from '../../../services/apiService';
import {
  money,
  PayrollInput,
  PayrollSelect,
  PayrollShell,
  PayrollTable,
  payrollAction,
  payrollCell,
  usePayrollWorkspace,
} from './PayrollShared';

const toNum = (val) => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// এক জায়গায় সব বেতনের হিসাব (DRY Principle)
const calculateSalaryTotals = (item = {}) => {
  const basic = toNum(item.base_salary);
  const houseRent = toNum(item.house_rent);
  const medical = toNum(item.medical_allowance);
  const conveyance = toNum(item.conveyance_allowance);
  const otherAllowance = toNum(item.other_allowance);

  const totalAllowances = houseRent + medical + conveyance + otherAllowance;
  const grossSalary = basic + totalAllowances;

  const pfDeduction = toNum(item.pf_deduction);
  const taxDeduction = toNum(item.tax_deduction);
  const totalDeduction = pfDeduction + taxDeduction;

  const estimatedNet = Math.max(0, grossSalary - totalDeduction);
  const bonusCap = toNum(item.bonus_cap);
  const maxMonthlyWithBonus = estimatedNet + bonusCap;

  return {
    basic,
    totalAllowances,
    grossSalary,
    totalDeduction,
    estimatedNet,
    bonusCap,
    maxMonthlyWithBonus,
  };
};

export default function AdminSalaryStructure() {
  const {
    data,
    error,
    setError,
    busy,
    form,
    editId,
    change,
    save,
    remove,
    startEdit,
    resetForm,
  } = usePayrollWorkspace('AdminSalaryStructure');

  const [officeLayers, setOfficeLayers] = useState([]);
  const [positions, setPositions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [layerFilter, setLayerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const officeLayerChoices = useMemo(
    () =>
      officeLayers
        .map((layer) => [String(layer.id || layer._id), layer.name])
        .filter(([id, name]) => id && name),
    [officeLayers]
  );

  const selectedOfficeLayerIds = useMemo(() => {
    if (Array.isArray(form.office_layer_ids) && form.office_layer_ids.length > 0) {
      return [...new Set(form.office_layer_ids.map(String))];
    }
    if (form.office_layer_id) {
      return [String(form.office_layer_id)];
    }
    return [];
  }, [form.office_layer_ids, form.office_layer_id]);

  const allOfficeLayersSelected =
    officeLayerChoices.length > 0 &&
    officeLayerChoices.every(([id]) => selectedOfficeLayerIds.includes(id));

  const setSelectedOfficeLayers = (ids) => {
    const uniqueIds = [...new Set(ids.map(String))];
    change('office_layer_ids', uniqueIds);
    change('office_layer_id', uniqueIds[0] || '');
  };

  const toggleOfficeLayer = (id) => {
    setSelectedOfficeLayers(
      selectedOfficeLayerIds.includes(id)
        ? selectedOfficeLayerIds.filter((selectedId) => selectedId !== id)
        : [...selectedOfficeLayerIds, id]
    );
  };

  useEffect(() => {
    let isMounted = true;
    Promise.allSettled([
      adminSidebarAPI.getAll(),
      managementAPI.getEmployeePositions(),
    ]).then(([layerResult, positionResult]) => {
      if (!isMounted) return;

      if (layerResult.status === 'fulfilled') {
        const items = Array.isArray(layerResult.value.data) ? layerResult.value.data : [];
        setOfficeLayers(items.filter((item) => item?.id || item?._id));
      } else {
        setError(
          layerResult.reason?.response?.data?.message ||
            'Office departments could not be loaded.'
        );
      }

      if (positionResult.status === 'fulfilled') {
        setPositions(
          Array.isArray(positionResult.value.data?.data)
            ? positionResult.value.data.data
            : []
        );
      } else {
        setError(
          positionResult.reason?.response?.data?.message ||
            'Designations could not be loaded.'
        );
      }
    });

    return () => {
      isMounted = false;
    };
  }, [setError]);

  // ফর্মের লাইভ ক্যালকুলেশন
  const summary = useMemo(() => calculateSalaryTotals(form), [form]);

  // স্ট্যান্ডার্ড ভাতা ও PF অটো-ফিল
  const applyStandardPreset = () => {
    const basic = toNum(form.base_salary);
    if (!basic) return;

    const hasExistingAllowances =
      toNum(form.house_rent) > 0 ||
      toNum(form.medical_allowance) > 0 ||
      toNum(form.conveyance_allowance) > 0 ||
      toNum(form.pf_deduction) > 0;

    if (
      hasExistingAllowances &&
      !window.confirm('Replace existing allowance & PF values with standard preset?')
    ) {
      return;
    }

    change('house_rent', String(Math.round(basic * 0.4)));
    change('medical_allowance', '1500');
    change('conveyance_allowance', '2000');
    change('pf_deduction', String(Math.round(basic * 0.05)));
  };

  // এডিট ক্যানসেল বা ফর্ম ক্লিয়ার হ্যান্ডলার
  const handleCancelEdit = () => {
    if (typeof resetForm === 'function') {
      resetForm();
      return;
    }
    [
      'name',
      'employee_position_id',
      'office_layer_id',
      'office_layer_ids',
      'effective_from',
      'base_salary',
      'house_rent',
      'medical_allowance',
      'conveyance_allowance',
      'other_allowance',
      'pf_deduction',
      'tax_deduction',
      'bonus_cap',
    ].forEach((field) => change(field, field === 'office_layer_ids' ? [] : ''));
    change('is_active', true);
  };

  // টেবিলের ডাটা ফিল্টার ও সার্চ
  const filteredRows = useMemo(() => {
    const list = Array.isArray(data?.data) ? data.data : [];
    const q = searchQuery.trim().toLowerCase();

    return list.filter((row) => {
      const matchesLayer =
        layerFilter === 'all' ||
        (Array.isArray(row.office_layer_ids) &&
          row.office_layer_ids.map(String).includes(String(layerFilter))) ||
        String(row.office_layer_id || '') === String(layerFilter);

      const isActive = Boolean(row.is_active);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && isActive) ||
        (statusFilter === 'inactive' && !isActive);

      const layerText = Array.isArray(row.office_layer_names)
        ? row.office_layer_names.join(' ')
        : row.office_layer_name || '';

      const matchesSearch =
        !q ||
        String(row.name || '').toLowerCase().includes(q) ||
        String(row.position_title || '').toLowerCase().includes(q) ||
        String(layerText).toLowerCase().includes(q);

      return matchesLayer && matchesStatus && matchesSearch;
    });
  }, [data?.data, searchQuery, layerFilter, statusFilter]);

  // ওভারভিউ KPI কার্ডের সামারি
  const kpiStats = useMemo(() => {
    const list = Array.isArray(data?.data) ? data.data : [];
    const activeRows = list.filter((r) => Boolean(r.is_active));

    const avgActiveGross =
      activeRows.length > 0
        ? activeRows.reduce(
            (acc, row) => acc + calculateSalaryTotals(row).grossSalary,
            0
          ) / activeRows.length
        : 0;

    return {
      totalStructures: list.length,
      activeCount: activeRows.length,
      avgActiveGross,
    };
  }, [data?.data]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || layerFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setLayerFilter('all');
    setStatusFilter('all');
  };

  return (
    <PayrollShell pageId="AdminSalaryStructure" error={error}>
      {/* Top KPI Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-slate-300 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Total Structures
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-slate-200/70">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {kpiStats.totalStructures}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Configured salary templates
          </p>
        </div>

        <div className="group rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40 p-4 shadow-xs transition hover:border-emerald-300 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
              Active Structures
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-2xl font-bold text-emerald-700">
              {kpiStats.activeCount}
            </p>
            <span className="text-xs font-medium text-slate-500">
              of {kpiStats.totalStructures} active
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Currently eligible for payroll
          </p>
        </div>

        <div className="group rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white to-indigo-50/40 p-4 shadow-xs transition hover:border-indigo-300 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold tracking-wide text-indigo-700 uppercase">
              Avg. Active Gross
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-indigo-700">
            {money(kpiStats.avgActiveGross)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Monthly average across active tiers
          </p>
        </div>
      </div>

      {/* Main Structure Form */}
      <form
        onSubmit={(event) => {
          if (selectedOfficeLayerIds.length === 0) {
            event.preventDefault();
            setError('Select at least one Office layer / Department.');
            return;
          }
          save(event);
        }}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
      >
        {/* Form Header */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {editId ? 'Edit Salary Structure' : 'Create Salary Structure'}
              </h2>
              {editId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Editing Mode
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Define structure identity, office layers, basic salary, allowances, and deductions.
            </p>
          </div>

          {summary.basic > 0 && (
            <button
              type="button"
              onClick={applyStandardPreset}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:w-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-fill Standard Preset (40% HR, 5% PF)
            </button>
          )}
        </div>

        {/* Section 1: Identity, Designation & Effective Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <PayrollInput
            label="Structure name"
            placeholder="e.g. Senior Officer — Operations"
            value={form.name || ''}
            onChange={(value) => change('name', value)}
          />

          <PayrollSelect
            label="Designation"
            value={form.employee_position_id || ''}
            onChange={(value) => {
              const numericId = String(value).match(/\d+/)?.[0] || '';
              change('employee_position_id', numericId);
            }}
            choices={positions.map((pos) => [String(pos.id), pos.title])}
            required
          />

          <PayrollInput
            label="Effective from"
            type="date"
            value={form.effective_from || ''}
            onChange={(value) => change('effective_from', value)}
          />
        </div>

        {/* Multi-Select Office Layer / Department Box */}
        <fieldset className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <legend className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-700 uppercase">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Office Layer / Department *
            </legend>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                {selectedOfficeLayerIds.length} of {officeLayerChoices.length} selected
              </span>

              <button
                type="button"
                disabled={officeLayerChoices.length === 0 || allOfficeLayersSelected}
                onClick={() =>
                  setSelectedOfficeLayers(officeLayerChoices.map(([id]) => id))
                }
                className="text-xs font-semibold text-indigo-700 transition hover:text-indigo-800 disabled:text-slate-400"
              >
                Select all
              </button>

              <button
                type="button"
                disabled={selectedOfficeLayerIds.length === 0}
                onClick={() => setSelectedOfficeLayers([])}
                className="text-xs font-semibold text-slate-500 transition hover:text-slate-700 disabled:text-slate-400"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-slate-200/80 bg-white p-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {officeLayerChoices.map(([id, name]) => {
              const checked = selectedOfficeLayerIds.includes(id);
              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition ${
                    checked
                      ? 'border-indigo-200 bg-indigo-50/70 font-medium text-indigo-950'
                      : 'border-transparent text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOfficeLayer(id)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="truncate">{name}</span>
                </label>
              );
            })}

            {officeLayerChoices.length === 0 && (
              <span className="col-span-full p-3 text-center text-xs font-medium text-amber-700">
                No office layers were found.
              </span>
            )}
          </div>
        </fieldset>

        {/* Section 2: Earnings & Allowances */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-wider text-slate-700 uppercase">
              Earnings & Allowances (BDT)
            </p>
            {summary.grossSalary > 0 && (
              <span className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                Total Allowances: {money(summary.totalAllowances)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <PayrollInput
              label="Basic salary *"
              type="number"
              min="0"
              value={form.base_salary ?? ''}
              onChange={(value) => change('base_salary', value)}
            />
            <PayrollInput
              label="House rent"
              type="number"
              min="0"
              value={form.house_rent ?? ''}
              onChange={(value) => change('house_rent', value)}
              required={false}
            />
            <PayrollInput
              label="Medical allowance"
              type="number"
              min="0"
              value={form.medical_allowance ?? ''}
              onChange={(value) => change('medical_allowance', value)}
              required={false}
            />
            <PayrollInput
              label="Conveyance"
              type="number"
              min="0"
              value={form.conveyance_allowance ?? ''}
              onChange={(value) => change('conveyance_allowance', value)}
              required={false}
            />
            <PayrollInput
              label="Other allowance"
              type="number"
              min="0"
              value={form.other_allowance ?? ''}
              onChange={(value) => change('other_allowance', value)}
              required={false}
            />
          </div>
        </div>

        {/* Section 3: Deductions, Bonus & Active Status */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4">
          <p className="mb-3 text-xs font-bold tracking-wider text-slate-700 uppercase">
            Deductions, Incentive & Status
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <PayrollInput
              label="Provident fund (PF)"
              type="number"
              min="0"
              value={form.pf_deduction ?? ''}
              onChange={(value) => change('pf_deduction', value)}
              required={false}
            />
            <PayrollInput
              label="Income tax / AIT"
              type="number"
              min="0"
              value={form.tax_deduction ?? ''}
              onChange={(value) => change('tax_deduction', value)}
              required={false}
            />
            <PayrollInput
              label="KPI / Bonus cap"
              type="number"
              min="0"
              value={form.bonus_cap ?? ''}
              onChange={(value) => change('bonus_cap', value)}
              required={false}
            />

            <div className="flex flex-col justify-end">
              <label className="flex h-[42px] cursor-pointer items-center justify-between rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-slate-400">
                <span>Active Structure</span>
                <input
                  type="checkbox"
                  checked={form.is_active !== false}
                  onChange={(e) => change('is_active', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Live Calculation Summary Bar + Action Buttons */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-slate-50/90 p-4 lg:flex-row lg:items-center">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div>
              <span className="block text-xs font-medium text-slate-500">
                Gross Salary
              </span>
              <p className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base">
                {money(summary.grossSalary)}
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500">
                Total Deductions
              </span>
              <p className="mt-0.5 text-sm font-bold text-rose-600 sm:text-base">
                -{money(summary.totalDeduction)}
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500">
                Estimated Net Pay
              </span>
              <p className="mt-0.5 text-sm font-extrabold text-emerald-700 sm:text-base">
                {money(summary.estimatedNet)}
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500">
                Max w/ Bonus Cap
              </span>
              <p className="mt-0.5 text-sm font-bold text-indigo-700 sm:text-base">
                {money(summary.maxMonthlyWithBonus)}
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {editId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 sm:w-auto"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-50 sm:w-auto"
            >
              {busy
                ? 'Saving…'
                : editId
                ? 'Update Structure'
                : 'Save Structure'}
            </button>
          </div>
        </div>
      </form>

      {/* Search & Filter Toolbar */}
      <div className="mt-6 mb-3.5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, designation, or department..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pr-3.5 pl-9 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            value={layerFilter}
            onChange={(e) => setLayerFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 sm:w-auto"
          >
            <option value="all">All Departments / Layers</option>
            {officeLayers.map((layer) => (
              <option
                key={layer.id || layer._id}
                value={String(layer.id || layer._id)}
              >
                {layer.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 sm:w-auto"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 sm:w-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Responsive Table Wrapper */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <PayrollTable
          headers={[
            'Structure Name',
            'Designation',
            'Department',
            'Basic',
            'Gross',
            'Deductions',
            'Est. Net',
            'Bonus Cap',
            'Effective',
            'Status',
            'Actions',
          ]}
          rows={filteredRows}
        >
          {(row) => {
            const totals = calculateSalaryTotals(row);
            const departmentLabel = Array.isArray(row.office_layer_names) && row.office_layer_names.length > 0
              ? row.office_layer_names.join(', ')
              : row.office_layer_name || '—';

            return (
              <>
                {payrollCell(
                  <span className="font-semibold text-slate-900">
                    {row.name || '—'}
                  </span>
                )}
                {payrollCell(row.position_title || '—')}
                {payrollCell(
                  <span className="text-xs font-medium text-slate-600">
                    {departmentLabel}
                  </span>
                )}
                {payrollCell(money(totals.basic))}
                {payrollCell(
                  <span className="font-semibold text-slate-800">
                    {money(totals.grossSalary)}
                  </span>
                )}
                {payrollCell(
                  totals.totalDeduction > 0 ? (
                    <span className="font-medium text-rose-600">
                      -{money(totals.totalDeduction)}
                    </span>
                  ) : (
                    money(0)
                  )
                )}
                {payrollCell(
                  <span className="font-bold text-emerald-700">
                    {money(totals.estimatedNet)}
                  </span>
                )}
                {payrollCell(
                  totals.bonusCap > 0 ? money(totals.bonusCap) : '—'
                )}
                {payrollCell(row.effective_from || '—')}
                {payrollCell(
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      row.is_active
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                        : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
                    }`}
                  >
                    {row.is_active ? 'Active' : 'Inactive'}
                  </span>
                )}
                {payrollAction(row, startEdit, remove)}
              </>
            );
          }}
        </PayrollTable>
      </div>
    </PayrollShell>
  );
}