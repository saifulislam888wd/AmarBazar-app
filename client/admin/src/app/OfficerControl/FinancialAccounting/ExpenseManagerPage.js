
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CircleDollarSign,
  Receipt,
  Search,
  Download,
  RefreshCw,
  Trash2,
  Wallet,
  Filter,
  X,
} from 'lucide-react';

import { managementAPI } from '../../../services/apiService';

import {
  errText,
  Field,
  input,
  List,
  monthStart,
  money,
  Notice,
  primary,
  Record,
  Stat,
  today,
  Workspace,
} from './FinanceShared';

const PAGE_SIZE = 10;

const initialForm = {
  title: '',
  category: '',
  amount: '',
  expense_date: today,
};

const downloadCSV = (items) => {
  const headers = [
    'Description',
    'Category',
    'Amount (BDT)',
    'Date',
  ];

  const escapeCSV = (value) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`;

  const rows = items.map((item) => [
    item.title,
    item.category,
    item.amount,
    item.date,
  ]);

  const csv = [
    headers,
    ...rows,
  ].map((row) => row.map(escapeCSV).join(',')).join('\n');

  const blob = new Blob(
    ['\uFEFF' + csv],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `expenses-${today}.csv`;
  link.click();

  URL.revokeObjectURL(url);
};

export default function ExpenseManagerPage() {
  const [report, setReport] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const [dateFrom, setDateFrom] = useState(monthStart);
  const [dateTo, setDateTo] = useState(today);

  const [page, setPage] = useState(1);

  // Load financial report
  const load = useCallback(async () => {
    setLoading(true);

    try {
      const response =
        await managementAPI.getFinancialReport({
          from: monthStart,
          to: today,
          expenses_only: 1,
        });

      setReport(response.data.data);
      setError('');
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Expense records
  const expenses = useMemo(
    () =>
      (report?.transactions || []).filter(
        (item) => item.type === 'expense'
      ),
    [report]
  );

  // Dynamic categories
  const categories = useMemo(
    () => [
      ...new Set(
        expenses
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ].sort(),
    [expenses]
  );

  // Search and filtering
  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        item.title?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query);

      const matchesCategory =
        category === 'all' ||
        item.category === category;

      const matchesFrom =
        !dateFrom || item.date >= dateFrom;

      const matchesTo =
        !dateTo || item.date <= dateTo;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFrom &&
        matchesTo
      );
    }).sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );
  }, [
    expenses,
    search,
    category,
    dateFrom,
    dateTo,
  ]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredExpenses.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedExpenses = filteredExpenses.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Filtered total
  const filteredTotal = filteredExpenses.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  // Create expense
  const save = async (event) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!form.title.trim() || !form.category.trim()) {
      setError('Description and category are required.');
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Please enter a valid expense amount.');
      return;
    }

    if (form.expense_date > today) {
      setError('Future expense dates are not allowed.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      await managementAPI.createFinancialExpense({
        ...form,
        title: form.title.trim(),
        category: form.category.trim(),
        amount,
      });

      setForm(initialForm);
      setNotice('Expense recorded successfully.');

      await load();
      setPage(1);
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setBusy(false);
    }
  };

  // Delete expense
  const remove = async (item) => {
    if (deleting !== null) return;

    if (
      !window.confirm(
        `Delete expense "${item.title}"?`
      )
    ) return;

    setDeleting(item.expense_id);
    setError('');
    setNotice('');

    try {
      await managementAPI.deleteFinancialExpense(
        item.expense_id
      );

      setNotice('Expense deleted successfully.');

      await load();
    } catch (requestError) {
      setError(errText(requestError));
    } finally {
      setDeleting(null);
    }
  };

  // Reset filters
  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setDateFrom(monthStart);
    setDateTo(today);
    setPage(1);
  };

  return (
    <Workspace
      title="Expense Management"
      subtitle="Manage, track and analyze your business expenses."
    >

      {/* Notifications */}
      {error && <Notice error>{error}</Notice>}
      {notice && <Notice>{notice}</Notice>}

      {/* Statistics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <Stat
          title="Total Monthly Expenses"
          value={
            loading
              ? '...'
              : money(report?.summary?.expenses)
          }
          icon={CircleDollarSign}
        />

        <Stat
          title="Expense Entries"
          value={loading ? '...' : expenses.length}
          icon={Receipt}
        />

        <Stat
          title="Filtered Expenses"
          value={loading ? '...' : filteredExpenses.length}
          icon={Wallet}
        />

        <Stat
          title="Filtered Amount"
          value={loading ? '...' : money(filteredTotal)}
          icon={CircleDollarSign}
        />

      </div>

      {/* Create Expense */}
      <section className="rounded-2xl border bg-white p-5 shadow-sm">

        <div className="mb-4 flex items-center gap-2">
          <CircleDollarSign size={21} />

          <h2 className="text-lg font-semibold">
            Add New Expense
          </h2>
        </div>

        <form
          onSubmit={save}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >

          <Field label="Description">
            <input
              required
              maxLength={120}
              value={form.title}
              onChange={(event) =>
                setForm({
                  ...form,
                  title: event.target.value,
                })
              }
              className={input}
              placeholder="Office rent"
            />
          </Field>

          <Field label="Category">
            <input
              required
              maxLength={60}
              value={form.category}
              onChange={(event) =>
                setForm({
                  ...form,
                  category: event.target.value,
                })
              }
              className={input}
              placeholder="Rent, salary, delivery"
            />
          </Field>

          <Field label="Amount (BDT)">
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(event) =>
                setForm({
                  ...form,
                  amount: event.target.value,
                })
              }
              className={input}
              placeholder="10000"
            />
          </Field>

          <Field label="Expense Date">
            <input
              required
              type="date"
              max={today}
              value={form.expense_date}
              onChange={(event) =>
                setForm({
                  ...form,
                  expense_date: event.target.value,
                })
              }
              className={input}
            />
          </Field>

          <div className="flex gap-2 sm:col-span-2 xl:col-span-4">

            <button
              disabled={busy}
              className={primary}
            >
              {busy ? 'Saving...' : 'Add Expense'}
            </button>

          </div>

        </form>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border bg-white p-5 shadow-sm">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

          <h2 className="flex items-center gap-2 font-semibold">
            <Filter size={18} />
            Search & Filters
          </h2>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
            >
              <X size={15} className="mr-1 inline" />
              Reset
            </button>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
            >
              <RefreshCw
                size={15}
                className="mr-1 inline"
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => downloadCSV(filteredExpenses)}
              disabled={!filteredExpenses.length}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <Download
                size={15}
                className="mr-1 inline"
              />
              Export CSV
            </button>

          </div>

        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

          <Field label="Search">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-3 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className={`${input} pl-9`}
                placeholder="Search expenses..."
              />
            </div>
          </Field>

          <Field label="Category">
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={input}
            >
              <option value="all">All Categories</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <Field label="From Date">
            <input
              type="date"
              value={dateFrom}
              max={dateTo || today}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
              className={input}
            />
          </Field>

          <Field label="To Date">
            <input
              type="date"
              value={dateTo}
              min={dateFrom}
              max={today}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              className={input}
            />
          </Field>

        </div>

      </section>

      {/* Expense List */}
      <section className="rounded-2xl border bg-white p-5 shadow-sm">

        <List
          title="Expense Transactions"
          loading={loading}
          empty="No expense records found."
        >

          {paginatedExpenses.map((item) => (
            <Record
              key={item.id}
              title={item.title}
              detail={`${item.category} · ${item.date}`}
              trailing={money(item.amount)}
              onDelete={() => remove(item)}
            />
          ))}

        </List>

        {/* Pagination */}
        {!loading && filteredExpenses.length > 0 && (

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">

            <p className="text-sm text-gray-500">
              Showing{' '}
              {(currentPage - 1) * PAGE_SIZE + 1}
              {' - '}
              {Math.min(
                currentPage * PAGE_SIZE,
                filteredExpenses.length
              )}
              {' of '}
              {filteredExpenses.length}
            </p>

            <div className="flex gap-2">

              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <span className="flex items-center px-2 text-sm">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>

            </div>

          </div>

        )}

      </section>

    </Workspace>
  );
}
