'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminSidebarAPI, managementAPI } from '../../../services/apiService';

const blankEmployee = { name: '', username: '', email: '', password: '', employee_position_id: '', office_layer_id: '' };
const sectionLabels = {
  orders: 'অর্ডার ম্যানেজমেন্ট',
  products: 'প্রোডাক্ট ম্যানেজমেন্ট',
};

const recordsFromResponse = (response) => {
  const body = response?.data;
  return Array.isArray(body?.data) ? body.data : Array.isArray(body?.data?.data) ? body.data.data : [];
};

export default function AdminEmployees({ initialTab = 'employees' }) {
  const isAssignmentView = ['assignments', 'orders', 'products'].includes(initialTab);
  const [tab, setTab] = useState(initialTab === 'assignments' ? 'orders' : initialTab);
  const [employees, setEmployees] = useState([]);
  const [positions, setPositions] = useState([]);
  const [officeLayers, setOfficeLayers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blankEmployee);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadEmployees = useCallback(async () => {
    const response = await managementAPI.getEmployees();
    setEmployees(recordsFromResponse(response));
  }, []);

  const loadApplications = useCallback(async () => {
    const response = await managementAPI.getEmployeeApplications();
    setApplications(recordsFromResponse(response));
  }, []);

  const loadPositions = useCallback(async () => {
    const response = await managementAPI.getEmployeePositions();
    setPositions(response.data?.data || []);
  }, []);

  const loadOfficeLayers = useCallback(async () => {
    const response = await adminSidebarAPI.getAll();
    setOfficeLayers(response.data || []);
  }, []);

  const loadAssignments = useCallback(async () => {
    const [orderResponse, productResponse] = await Promise.all([
      managementAPI.getOrders(),
      managementAPI.getProducts(),
    ]);
    setOrders(recordsFromResponse(orderResponse));
    setProducts(recordsFromResponse(productResponse));
  }, []);

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requests = [loadEmployees()];
      if (isAssignmentView) requests.push(loadAssignments());
      else requests.push(loadApplications(), loadPositions(), loadOfficeLayers());
      await Promise.all(requests);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [isAssignmentView, loadApplications, loadAssignments, loadEmployees, loadOfficeLayers, loadPositions, tab]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  const clearForm = () => {
    setForm(blankEmployee);
    setEditingId(null);
  };

  const submitEmployee = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = { ...form };
      if (editingId && !payload.password) delete payload.password;
      if (editingId) {
        await managementAPI.updateEmployee(editingId, payload);
        setNotice('কর্মকর্তার তথ্য ও পদ আপডেট হয়েছে।');
      } else {
        await managementAPI.createEmployee(payload);
        setNotice('কর্মকর্তার account তৈরি হয়েছে। এখন employee login page থেকে প্রবেশ করতে পারবেন।');
      }
      clearForm();
      await Promise.all([loadEmployees(), loadPositions()]);
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors
        ? Object.values(validationErrors).flat().join(' ')
        : requestError.response?.data?.message || 'কর্মকর্তার তথ্য সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const editEmployee = (employee) => {
    setEditingId(employee.id);
    setForm({
      name: employee.name || '',
      username: employee.username || '',
      email: employee.email || '',
      password: '',
      employee_position_id: String(employee.employee_position_id || employee.employee_position?.id || ''),
      office_layer_id: String(employee.office_layer_id || ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const reviewApplication = async (application, status, positionId = '', officeLayerId = '') => {
    setError('');
    setNotice('');
    try {
      await managementAPI.reviewEmployeeApplication(application.id, {
        status,
        ...(status === 'approved' ? { employee_position_id: positionId, office_layer_id: officeLayerId } : {}),
      });
      setNotice(status === 'approved' ? `${application.username} User ID অনুমোদন করে account তৈরি হয়েছে।` : 'কর্মচারীর আবেদন প্রত্যাখ্যান করা হয়েছে।');
      await Promise.all([loadApplications(), loadEmployees(), loadPositions()]);
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors
        ? Object.values(validationErrors).flat().join(' ')
        : requestError.response?.data?.message || 'আবেদনের সিদ্ধান্ত সংরক্ষণ করা যায়নি।');
    }
  };

  const deleteEmployee = async (employee) => {
    if (!window.confirm(`${employee.name} কর্মকর্তার account মুছে ফেলবেন? বরাদ্দ করা কাজ unassigned হবে।`)) return;
    setError('');
    setNotice('');
    try {
      await managementAPI.deleteEmployee(employee.id);
      setEmployees((current) => current.filter((item) => item.id !== employee.id));
      await loadPositions();
      setNotice('কর্মকর্তার account মুছে ফেলা হয়েছে।');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'কর্মকর্তার account মুছে ফেলা যায়নি।');
    }
  };

  const assign = async (kind, item, value) => {
    const key = `${kind}:${item.id ?? item._id}`;
    setSavingAssignment(key);
    setError('');
    setNotice('');
    try {
      const employeeId = value ? Number(value) : null;
      if (kind === 'order') {
        await managementAPI.assignOrder(item.id, employeeId);
      } else {
        await managementAPI.assignProduct(item.id ?? item._id, employeeId);
      }
      setNotice(kind === 'order' ? 'অর্ডারের দায়িত্ব বরাদ্দ হয়েছে।' : 'প্রোডাক্টের দায়িত্ব বরাদ্দ হয়েছে।');
      await loadAssignments();
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors;
      setError(validationErrors
        ? Object.values(validationErrors).flat().join(' ')
        : requestError.response?.data?.message || 'দায়িত্ব বরাদ্দ করা যায়নি।');
    } finally {
      setSavingAssignment('');
    }
  };

  const eligibleEmployees = useMemo(() => ({
    orders: employees.filter((employee) => employee.employee_type === 'orders'),
    products: employees.filter((employee) => employee.employee_type === 'products'),
  }), [employees]);
  const availablePositions = positions.filter((position) => (
    (position.is_active && Number(position.filled_count || 0) < Number(position.slots || 0))
    || String(position.id) === String(form.employee_position_id)
  ));

  const tabs = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড' },
    { id: 'employees', label: 'কর্মকর্তা ও অনুমতি' },
    { id: 'applications', label: `নতুন আবেদন${applications.length ? ` (${applications.length})` : ''}` },
    { id: 'orders', label: 'অর্ডার বরাদ্দ' },
    { id: 'products', label: 'প্রোডাক্ট বরাদ্দ' },
  ];
  const visibleTabs = tabs.filter((item) => isAssignmentView
    ? ['orders', 'products'].includes(item.id)
    : ['employees', 'applications'].includes(item.id));

  return (
    <section className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">{isAssignmentView ? 'Staff ও কাজ বরাদ্দ' : 'Account Session'}</h1>
        <p className="mt-1 text-sm text-slate-500">{isAssignmentView ? 'কর্মচারীদের অর্ডার ও প্রোডাক্টের দায়িত্ব বরাদ্দ করুন।' : 'সকল বর্তমান কর্মচারী, নতুন আবেদন, অ্যাকাউন্ট ও চাকরির অনুমতি পরিচালনা করুন।'}</p>
      </header>

      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200">
        {visibleTabs.map((item) => (
          <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold ${tab === item.id ? 'border-orange-500 text-orange-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <section className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DashboardSummary label="মোট কর্মচারী ও কর্মকর্তা" value={employees.length} />
            <DashboardSummary label="অনুমোদনের অপেক্ষায়" value={applications.length} />
            <DashboardSummary label="নির্দিষ্ট বিভাগে অনুমতিপ্রাপ্ত" value={employees.filter((employee) => ['orders', 'products'].includes(employee.employee_type)).length} />
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
              <div>
                <h2 className="font-bold text-slate-800">সকল কর্মচারী ও কর্মকর্তার তালিকা</h2>
                <p className="mt-1 text-xs text-slate-500">মোট {employees.length}টি account</p>
              </div>
              <button type="button" onClick={() => { clearForm(); setTab('employees'); }} className="rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700">
                + নতুন কর্মকর্তা
              </button>
            </div>
            {loading ? <p className="p-6 text-center text-sm text-slate-500">তথ্য লোড হচ্ছে…</p> : employees.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">এখনো কোনো কর্মকর্তা account নেই। নতুন কর্মকর্তা যোগ করতে উপরের বাটনে ক্লিক করুন।</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">নাম / User ID</th>
                      <th className="px-5 py-3 font-semibold">ইমেইল</th>
                      <th className="px-5 py-3 font-semibold">অনুমতি</th>
                      <th className="px-5 py-3 text-right font-semibold">কাজ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employees.map((employee) => (
                      <tr key={employee.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-800">{employee.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{employee.username || 'User ID নেই'}</p>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{employee.email}</td>
                        <td className="px-5 py-3">
                          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800">
                            {officeLayers.find((layer) => String(layer.id) === String(employee.office_layer_id))?.name || sectionLabels[employee.employee_type] || 'Office layer not assigned'}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => { editEmployee(employee); setTab('employees'); }} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">সম্পাদনা</button>
                            <button type="button" onClick={() => deleteEmployee(employee)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">মুছুন</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab('applications')} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              নতুন আবেদন দেখুন{applications.length ? ` (${applications.length})` : ''}
            </button>
            <button type="button" onClick={() => setTab('orders')} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">অর্ডার বরাদ্দ</button>
            <button type="button" onClick={() => setTab('products')} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">প্রোডাক্ট বরাদ্দ</button>
          </div>
        </section>
      )}

      {tab === 'employees' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
          <form onSubmit={submitEmployee} className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'কর্মকর্তার তথ্য সম্পাদনা' : 'নতুন account তৈরি'}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">নির্বাচিত পদ অনুযায়ী কর্মীর কাজের বিভাগ ও সাইটের অনুমতি নির্ধারিত হবে।</p>
            </div>
            <label className="block text-sm font-medium text-slate-700">নাম
              <input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
            </label>
            <label className="block text-sm font-medium text-slate-700">User ID
              <input required minLength={3} maxLength={50} pattern="(?=.*[@._-])[A-Za-z0-9@._-]+" autoComplete="username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
            </label>
            <label className="block text-sm font-medium text-slate-700">পদ টাইটেল
              <select required value={form.employee_position_id} onChange={(event) => setForm({ ...form, employee_position_id: event.target.value })} className="mt-1.5 w-full rounded-lg border bg-white p-2.5">
                <option value="">পদ নির্বাচন করুন</option>
                {availablePositions.map((position) => <option key={position.id} value={position.id}>{position.title} · নিয়োগ {position.filled_count || 0}/{position.slots}</option>)}
              </select>
              {positions.length === 0 && <span className="mt-1 block text-xs font-normal text-amber-700">নিয়োগের আগে পদ ও নিয়োগসংখ্যা যোগ করুন।</span>}
            </label>
            <label className="block text-sm font-medium text-slate-700">Office Layer *
              <select required value={form.office_layer_id} onChange={(event) => setForm({ ...form, office_layer_id: event.target.value })} className="mt-1.5 w-full rounded-lg border bg-white p-2.5">
                <option value="">Select an office layer</option>
                {officeLayers.map((layer) => <option key={layer.id} value={layer.id}>{layer.name}</option>)}
              </select>
              {officeLayers.length === 0 && <span className="mt-1 block text-xs font-normal text-amber-700">Create an office layer in Office Structure before registering staff.</span>}
            </label>
<label className="block text-sm font-medium text-slate-700">ইমেইল
              <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
            </label>
            <label className="block text-sm font-medium text-slate-700">পাসওয়ার্ড {editingId && <span className="font-normal text-slate-400">(পরিবর্তন না করলে ফাঁকা রাখুন)</span>}
              <input required={!editingId} minLength={8} type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
            </label>
            
            
            <div className="flex gap-2">
              <button disabled={saving || !form.employee_position_id || !form.office_layer_id} className="flex-1 rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60">{saving ? 'সংরক্ষণ হচ্ছে…' : editingId ? 'পরিবর্তন সংরক্ষণ' : 'Account তৈরি'}</button>
              {editingId && <button type="button" onClick={clearForm} className="rounded-lg border px-4 py-2.5 font-semibold text-slate-600">বাতিল</button>}
            </div>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b px-5 py-4"><h2 className="font-bold text-slate-800">কর্মকর্তার তালিকা</h2></div>
            {loading ? <p className="p-6 text-center text-sm text-slate-500">তথ্য লোড হচ্ছে…</p> : employees.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">এখনো কোনো কর্মকর্তা account নেই।</p> : (
              <div className="divide-y divide-slate-100">
                {employees.map((employee) => (
                  <article key={employee.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">{employee.name}</p>
                      <p className="text-sm font-medium text-orange-700">{employee.employee_position?.title || employee.job_title || 'পদবী নির্ধারিত নয়'}</p>
                      <p className="truncate text-sm text-slate-500">{employee.email} · User ID: <span className="font-semibold text-slate-700">{employee.username}</span></p>
                      <span className="mt-1 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800">{officeLayers.find((layer) => String(layer.id) === String(employee.office_layer_id))?.name || sectionLabels[employee.employee_type] || 'Office layer not assigned'}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => editEmployee(employee)} className="rounded-lg border px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
                      <button type="button" onClick={() => deleteEmployee(employee)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">মুছুন</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-800">কর্মচারী registration আবেদন</h2>
              <p className="mt-1 text-xs text-slate-500">অনুমোদনের সময় পদ নির্বাচন করুন; অনুমোদনের পরেই login চালু হবে।</p>
            </div>
            <button type="button" onClick={() => loadApplications().catch((requestError) => setError(requestError.response?.data?.message || 'আবেদন লোড করা যায়নি।'))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              আবেদন রিফ্রেশ
            </button>
          </div>

                    {loading ? <p className="p-6 text-center text-sm text-slate-500">আবেদন লোড হচ্ছে…</p> : applications.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">কোনো নতুন আবেদন নেই।</p> : (
            <div className="divide-y divide-slate-100">
              
              {applications.map((application) => <EmployeeApplicationCard key={application.id} application={application} positions={positions} officeLayers={officeLayers} onReview={reviewApplication} />)}
            </div>
          )}
        </section>
      )}

      {tab === 'orders' && (
        <AssignmentTable
          title="অর্ডারের দায়িত্ব"
          loading={loading}
          emptyLabel="কোনো অর্ডার পাওয়া যায়নি।"
          rows={orders}
          kind="order"
          employees={eligibleEmployees.orders}
          savingKey={savingAssignment}
          onAssign={assign}
          getLabel={(order) => `${order.order_number || `Order #${order.id}`} · ${order.user?.name || order.shipping_name || 'Customer'}`}
          getAssigned={(order) => order.assigned_employee_id}
          getMeta={(order) => `Status: ${order.status} · ৳${order.total}`}
        />
      )}

      {tab === 'products' && (
        <AssignmentTable
          title="প্রোডাক্টের দায়িত্ব"
          loading={loading}
          emptyLabel="কোনো প্রোডাক্ট পাওয়া যায়নি।"
          rows={products}
          kind="product"
          employees={eligibleEmployees.products}
          savingKey={savingAssignment}
          onAssign={assign}
          getLabel={(product) => product.name}
          getAssigned={(product) => product.assigned_employee_id}
          getMeta={(product) => `Stock: ${product.stock ?? 0} · SKU: ${product.sku || '—'}`}
        />
      )}
    </section>
  );
}

function EmployeeApplicationCard({ application, positions, officeLayers, onReview }) {
  const [positionId, setPositionId] = useState(String(application.employee_position_id || ''));
  const [officeLayerId, setOfficeLayerId] = useState(String(application.office_layer_id || ''));
  const [saving, setSaving] = useState(false);

  const review = async (status) => {
    setSaving(true);
    try {
      await onReview(application, status, positionId, officeLayerId);
    } finally {
      setSaving(false);
    }
  };

  const availablePositions = positions.filter((position) => position.is_active && Number(position.filled_count || 0) < Number(position.slots || 0));
  const canApprove = Boolean(positionId && officeLayerId);

  return (
    <article className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <p className="font-bold text-slate-800">{application.name}</p>
        <p className="mt-1 text-sm text-slate-500">{application.email}</p>
        <p className="mt-1 text-sm text-slate-600">Requested User ID: <span className="font-semibold">{application.username}</span></p>
        <p className="mt-1 text-sm text-slate-600">NID: <span className="font-semibold">{application.nid_number || '—'}</span></p>
        <p className="mt-1 text-sm text-slate-600">Date of birth: <span className="font-semibold">{application.date_of_birth ? new Date(`${application.date_of_birth}T00:00:00`).toLocaleDateString() : '—'}</span></p>
        <p className="mt-1 max-w-xl whitespace-pre-wrap text-sm text-slate-600">Address: <span className="font-medium">{application.address || '—'}</span></p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Select rank" required value={positionId} onChange={(event) => setPositionId(event.target.value)} className="max-w-48 rounded-lg border bg-white p-2 text-sm">
          <option value="">Select rank</option>
          {availablePositions.map((position) => <option key={position.id} value={position.id}>{position.title} ? {position.slots - position.filled_count} available</option>)}
        </select>
        <select aria-label="Select office layer" required value={officeLayerId} onChange={(event) => setOfficeLayerId(event.target.value)} className="rounded-lg border bg-white p-2 text-sm">
          <option value="">Select office layer</option>
          {officeLayers.map((layer) => <option key={layer.id} value={layer.id}>{layer.name}</option>)}
        </select>
        <button type="button" disabled={saving || !canApprove} onClick={() => review('approved')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Approve</button>
        <button type="button" disabled={saving} onClick={() => review('rejected')} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">Reject</button>
      </div>
    </article>
  );
}

function DashboardSummary({ label, value }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
    </article>
  );
}

function AssignmentTable({ title, loading, emptyLabel, rows, kind, employees, savingKey, onAssign, getLabel, getAssigned, getMeta }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b px-5 py-4"><h2 className="font-bold text-slate-800">{title}</h2></div>
      {loading ? <p className="p-6 text-center text-sm text-slate-500">তথ্য লোড হচ্ছে…</p> : rows.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">{emptyLabel}</p> : (
        <div className="divide-y divide-slate-100">
          {rows.map((row) => {
            const id = row.id ?? row._id;
            const key = `${kind}:${id}`;
            return (
              <article key={id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.7fr)] md:items-center">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{getLabel(row)}</p>
                  <p className="mt-1 text-xs text-slate-500">{getMeta(row)}</p>
                </div>
                <select aria-label={`${getLabel(row)} বরাদ্দ করুন`} disabled={savingKey === key} value={getAssigned(row) ?? ''} onChange={(event) => onAssign(kind, row, event.target.value)} className="w-full rounded-lg border bg-white p-2.5 text-sm disabled:opacity-60">
                  <option value="">কাউকে বরাদ্দ নয়</option>
                  {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {sectionLabels[employee.employee_type]}</option>)}
                </select>
              </article>
            );
          })}
        </div>
      )}
      {!loading && rows.length > 0 && employees.length === 0 && <p className="border-t bg-amber-50 p-4 text-sm text-amber-900">এই section-এর permission দেওয়া কোনো কর্মকর্তা নেই। আগে কর্মকর্তার তালিকা থেকে account তৈরি করুন।</p>}
    </section>
  );
}
