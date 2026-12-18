'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { managementAPI } from '../../services/apiService';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await managementAPI.getCustomers({ page, search });
      setCustomers(data.data || []);
      setPagination({
        current_page: data.current_page || 1,
        last_page: data.last_page || 1,
        total: data.total || 0,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customer list</h1>
          <p className="mt-1 text-sm text-slate-500">à¦¨à¦¿à¦¬à¦¨à§à¦§à¦¿à¦¤ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦à¦¬à¦‚ à¦¤à¦¾à¦¦à§‡à¦° à¦¸à¦‚à¦°à¦•à§à¦·à¦¿à¦¤ à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾ à¦¦à§‡à¦–à§à¦¨à¥¤</p>
        </div>
        <span className="rounded-full bg-orange-100 px-3 py-1.5 text-sm font-semibold text-orange-700">
          à¦®à§‹à¦Ÿ {pagination.total} à¦œà¦¨
        </span>
      </div>

      <form onSubmit={handleSearch} className="mb-5 flex flex-wrap gap-2">
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="à¦¨à¦¾à¦®, à¦‡à¦®à§‡à¦‡à¦² à¦¬à¦¾ à¦«à§‹à¦¨ à¦¦à¦¿à§Ÿà§‡ à¦–à§à¦à¦œà§à¦¨"
          aria-label="à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦–à§à¦à¦œà§à¦¨"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400"
        />
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">
          <Search size={16} />
          à¦–à§à¦à¦œà§à¦¨
        </button>
      </form>

      {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="rounded-xl border p-8 text-center text-sm text-slate-500">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦²à§‹à¦¡ à¦¹à¦šà§à¦›à§‡â€¦</div>
      ) : customers.length === 0 ? (
        <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {search ? 'à¦à¦‡ à¦…à¦¨à§à¦¸à¦¨à§à¦§à¦¾à¦¨à§‡ à¦•à§‹à¦¨à§‹ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦ªà¦¾à¦“à§Ÿà¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤' : 'à¦à¦–à¦¨à§‹ à¦•à§‹à¦¨à§‹ à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦¨à§‡à¦‡à¥¤'}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦°</th>
                  <th className="px-4 py-3">à¦«à§‹à¦¨</th>
                  <th className="px-4 py-3">à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾</th>
                  <th className="px-4 py-3">à¦…à¦°à§à¦¡à¦¾à¦°</th>
                  <th className="px-4 py-3">à¦¯à§‹à¦— à¦¦à¦¿à§Ÿà§‡à¦›à§‡à¦¨</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {customers.map((customer) => {
                  const address = customer.shipping_address || {};
                  return (
                    <tr key={customer.id} className="align-top hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{customer.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{customer.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{customer.phone || 'â€”'}</td>
                      <td className="max-w-xs px-4 py-3 text-slate-600">
                        {address.address ? (
                          <>
                            <p>{address.address}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{address.city || ''}</p>
                          </>
                        ) : 'â€”'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{customer.orders_count || 0}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {customer.created_at ? new Date(customer.created_at).toLocaleDateString() : 'â€”'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <span>à¦ªà§ƒà¦·à§à¦ à¦¾ {pagination.current_page} / {pagination.last_page}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                à¦†à¦—à§‡à¦° à¦ªà§ƒà¦·à§à¦ à¦¾
              </button>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                à¦ªà¦°à§‡à¦° à¦ªà§ƒà¦·à§à¦ à¦¾
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default AdminCustomers;
