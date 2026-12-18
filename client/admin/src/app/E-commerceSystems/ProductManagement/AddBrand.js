// src/app/Admin/E-commerceSystems/ProductManagement/AddBrand.js

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { brandAPI } from '../../../services/apiService';
import SwitchButton from '../../../../../shared/ui/components/buttons/SwitchButton';

const emptyForm = { name: '', description: '', is_active: true };

const AddBrand = () => {
  const [brands, setBrands] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'hidden'
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadBrands = useCallback(async () => {
    try {
      setIsLoading(true);
      setRequestError('');
      const { data } = await brandAPI.getAllForAdmin();
      setBrands(Array.isArray(data) ? data : []);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Brand list could not be loaded.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const stats = useMemo(() => {
    const active = brands.filter((b) => b.is_active !== false).length;
    return {
      total: brands.length,
      active,
      hidden: brands.length - active,
    };
  }, [brands]);

  const visibleBrands = useMemo(() => {
    const term = search.trim().toLowerCase();
    return brands.filter((brand) => {
      const isActive = brand.is_active !== false;
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'hidden' && isActive) return false;
      if (!term) return true;
      return `${brand.name} ${brand.description || ''}`.toLowerCase().includes(term);
    });
  }, [brands, search, statusFilter]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setRequestError('Brand name is required.');
      return;
    }

    setIsSaving(true);
    setRequestError('');
    setSuccessMessage('');
    try {
      const payload = { ...form, name, description: form.description.trim() || null };
      const { data } = editingId
        ? await brandAPI.update(editingId, payload)
        : await brandAPI.create(payload);

      setBrands((current) =>
        editingId
          ? current.map((brand) => (brand.id === editingId ? data : brand))
          : [data, ...current],
      );
      setSuccessMessage(editingId ? 'Brand updated successfully.' : 'Brand added successfully.');
      resetForm();
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      setRequestError(
        validationErrors
          ? Object.values(validationErrors).flat().join(' ')
          : error.response?.data?.message || 'Brand could not be saved.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleBrandVisibility = async (brand) => {
    if (togglingId === brand.id) return;
    const nextStatus = !(brand.is_active !== false);

    setTogglingId(brand.id);
    setRequestError('');
    setSuccessMessage('');
    try {
      const payload = {
        name: brand.name,
        description: brand.description || null,
        is_active: nextStatus,
      };
      const { data } = await brandAPI.update(brand.id, payload);

      setBrands((current) =>
        current.map((item) => (item.id === brand.id ? data : item)),
      );

      if (editingId === brand.id) {
        setForm((current) => ({ ...current, is_active: nextStatus }));
      }

      setSuccessMessage(
        `"${brand.name}" is now ${nextStatus ? 'visible to customers' : 'hidden'}.`,
      );
    } catch (error) {
      setRequestError(
        error.response?.data?.message || 'Could not update brand visibility.',
      );
    } finally {
      setTogglingId(null);
    }
  };

  const editBrand = (brand) => {
    setForm({
      name: brand.name || '',
      description: brand.description || '',
      is_active: brand.is_active !== false,
    });
    setEditingId(brand.id);
    setRequestError('');
    setSuccessMessage('');
  };

  const deleteBrand = async (brand) => {
    if (!window.confirm(`Delete "${brand.name}"? Products using this brand will remain.`)) return;
    setRequestError('');
    setSuccessMessage('');
    try {
      await brandAPI.delete(brand.id);
      setBrands((current) => current.filter((item) => item.id !== brand.id));
      if (editingId === brand.id) resetForm();
      setSuccessMessage(`"${brand.name}" deleted.`);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Brand could not be deleted.');
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* Top Header & Quick Stats */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20">
            <Tag size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Brand Management
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Create, organize, and control brand visibility across your store.
            </p>
          </div>
        </div>

        {/* Stat Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Total: <strong className="font-bold text-slate-900 dark:text-white">{stats.total}</strong>
          </span>
          <span className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
            Active: <strong className="font-bold">{stats.active}</strong>
          </span>
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            Hidden: <strong className="font-bold">{stats.hidden}</strong>
          </span>
        </div>
      </header>

      {/* Alerts */}
      {requestError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm dark:border-red-900/50 dark:bg-red-950/60 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0 text-red-600 dark:text-red-400" />
            <span>{requestError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRequestError('')}
            className="rounded-lg p-1 hover:bg-red-100 dark:hover:bg-red-900/50"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/60 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="rounded-lg p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Main Two-Column Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(310px,0.85fr)_minmax(0,1.4fr)]">
        {/* Left: Sticky Form Card */}
        <form
          onSubmit={submit}
          className={`space-y-4 rounded-2xl border bg-white p-5 shadow-sm transition-all lg:sticky lg:top-6 dark:bg-slate-900 ${
            editingId
              ? 'border-indigo-400 ring-4 ring-indigo-500/10 dark:border-indigo-500'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                  editingId
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400'
                }`}
              >
                {editingId ? <Edit3 size={15} /> : <Sparkles size={15} />}
              </span>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {editingId ? 'Edit Brand' : 'Add New Brand'}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X size={13} />
                Cancel
              </button>
            )}
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Brand Name <span className="text-red-500">*</span>
              <input
                required
                maxLength={255}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="e.g. Fresh Farm, Aarong, Samsung"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:bg-slate-800"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Short summary or origin details about this brand..."
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:bg-slate-800"
              />
            </label>

            {/* Toggle Switch Style Checkbox */}
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 transition hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800">
              <div className="pr-3">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Customer Visibility
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {form.is_active
                    ? 'Visible in store filters and product pages'
                    : 'Hidden from storefront customers'}
                </p>
              </div>
              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, is_active: event.target.checked }))
                  }
                  className="peer sr-only"
                />
                <div className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600 peer-focus:ring-4 peer-focus:ring-indigo-500/20 dark:bg-slate-700" />
                <div className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="animate-spin" size={17} />
            ) : editingId ? (
              <Check size={17} />
            ) : (
              <Plus size={17} />
            )}
            {isSaving ? 'Saving...' : editingId ? 'Update Brand' : 'Create Brand'}
          </button>
        </form>

        {/* Right: Brand Directory (List / Grid View) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* Toolbar: Filter Tabs + Search + View Switcher */}
          <div className="flex flex-col gap-3 border-b border-slate-200/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            {/* Status Filter Pills */}
            <div className="inline-flex self-start rounded-xl bg-slate-100 p-1 sm:self-auto dark:bg-slate-800">
              {[
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'hidden', label: 'Hidden' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab.key
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input + List/Grid Toggle */}
            <div className="flex flex-1 items-center gap-2 sm:justify-end">
              <div className="relative flex-1 sm:max-w-56">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search brands..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-9 text-sm text-slate-900 transition outline-none focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* View Mode Switcher (List vs Grid) */}
              <div
                role="group"
                aria-label="Layout view"
                className="inline-flex shrink-0 rounded-xl border border-slate-200/80 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="List view"
                  aria-label="List view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === 'list'
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <List size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                  aria-label="Grid view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === 'grid'
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Content Area */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
              <Loader2 className="animate-spin text-indigo-600" size={24} />
              <span>Loading brand directory...</span>
            </div>
          ) : visibleBrands.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Tag size={22} />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                {search || statusFilter !== 'all' ? 'No matching brands' : 'No brands added yet'}
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {search || statusFilter !== 'all'
                  ? 'Try adjusting your search keywords or filter selection.'
                  : 'Use the form on the left to add your first product brand.'}
              </p>
            </div>
          ) : viewMode === 'list' ? (
            /* LIST VIEW */
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {visibleBrands.map((brand) => {
                const isActive = brand.is_active !== false;
                const isBeingEdited = editingId === brand.id;
                const isToggling = togglingId === brand.id;
                const initial = (brand.name || 'B').charAt(0).toUpperCase();

                return (
                  <li
                    key={brand.id}
                    className={`group flex items-center justify-between gap-3.5 p-4 transition-colors ${
                      isBeingEdited
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/15 dark:bg-indigo-950 dark:text-indigo-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {initial}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {brand.name}
                          </p>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {isActive ? <Eye size={11} /> : <EyeOff size={11} />}
                            {isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>

                        {brand.description ? (
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {brand.description}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs italic text-slate-400 dark:text-slate-500">
                            No description provided
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons + Customer Visibility Toggle */}
                    <div className="flex shrink-0 items-center gap-2">
                      <SwitchButton
                        checked={isActive}
                        disabled={isToggling}
                        loading={isToggling}
                        size="lg"
                        onChange={() => toggleBrandVisibility(brand)}
                        ariaLabel={`Toggle visibility for ${brand.name}`}
                        title={
                          isActive
                            ? 'Active (Click to hide from customers)'
                            : 'Hidden (Click to show to customers)'
                        }
                      />

                      <div className="mx-0.5 h-5 w-px bg-slate-200 dark:bg-slate-800" />

                      <button
                        type="button"
                        onClick={() => editBrand(brand)}
                        title="Edit brand"
                        aria-label={`Edit ${brand.name}`}
                        className="rounded-xl p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBrand(brand)}
                        title="Delete brand"
                        aria-label={`Delete ${brand.name}`}
                        className="rounded-xl p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            /* GRID VIEW (BOX LAYOUT) */
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleBrands.map((brand) => {
                const isActive = brand.is_active !== false;
                const isBeingEdited = editingId === brand.id;
                const isToggling = togglingId === brand.id;
                const initial = (brand.name || 'B').charAt(0).toUpperCase();

                return (
                  <div
                    key={brand.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                      isBeingEdited
                        ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15 dark:border-indigo-500 dark:bg-indigo-950/30'
                        : 'border-slate-200/80 bg-slate-50/40 hover:border-slate-300 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {/* Card Header: Initial + Status Badge */}
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold ${
                            isActive
                              ? 'bg-indigo-100/80 text-indigo-700 ring-1 ring-indigo-500/20 dark:bg-indigo-950 dark:text-indigo-300'
                              : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {initial}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {isActive ? <Eye size={11} /> : <EyeOff size={11} />}
                          {isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      {/* Brand Name & Description */}
                      <div className="mt-3.5">
                        <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {brand.name}
                        </h3>
                        {brand.description ? (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {brand.description}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs italic text-slate-400 dark:text-slate-500">
                            No description provided
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Visibility Switch + Edit/Delete */}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                      <SwitchButton
                        checked={isActive}
                        disabled={isToggling}
                        loading={isToggling}
                        size="md"
                        onChange={() => toggleBrandVisibility(brand)}
                        ariaLabel={`Toggle visibility for ${brand.name}`}
                        title={
                          isActive
                            ? 'Active (Click to hide from customers)'
                            : 'Hidden (Click to show to customers)'
                        }
                      />

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => editBrand(brand)}
                          title="Edit brand"
                          aria-label={`Edit ${brand.name}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-indigo-400"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBrand(brand)}
                          title="Delete brand"
                          aria-label={`Delete ${brand.name}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-red-400"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default AddBrand;