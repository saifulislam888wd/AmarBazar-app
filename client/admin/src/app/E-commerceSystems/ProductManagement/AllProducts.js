// src/app/Admin/E-commerceSystems/ProductManagement/AllProducts.js
import { useCallback, useContext, useEffect, useState } from 'react';
import { Eye, LayoutGrid, List, LoaderCircle, Pencil, Plus, Trash2, UsersRound, X } from 'lucide-react';
import { managementAPI, productAPI } from '../../../services/apiService';
import { NotificationContext } from '../../../context/NotificationContext';
import ProductForm from '../../../components/(storefront)/AddProductForm/ProductForm';
import ProductManagementCard from './ProductManagementCard';
import SavedProductPreview from './SavedProductPreview';

const SEEN_REVIEWS_KEY = 'admin_seen_product_review_ids_v1';

const loadSeenReviewIds = () => {
  try {
    const data = JSON.parse(localStorage.getItem(SEEN_REVIEWS_KEY) || '[]');
    return Array.isArray(data) ? data.map(String) : [];
  } catch {
    return [];
  }
};

const saveSeenReviewIds = (ids) => {
  try {
    localStorage.setItem(SEEN_REVIEWS_KEY, JSON.stringify([...new Set(ids.map(String))]));
  } catch {
    // ignore storage errors
  }
};

const getOrderCount = (product) => {
  const value = Number(
    product?.ordersCount ??
      product?.orders_count ??
      product?.orderCount ??
      product?.order_count ??
      product?.totalOrders ??
      product?.total_orders ??
      (Array.isArray(product?.orders) ? product.orders.length : 0)
  );
  return Number.isFinite(value) && value >= 0 ? value : 0;
};

const parseReviewNotification = (item) => {
  const productId = item.productId || item.product_id || item.data?.productId || item.data?.product_id;
  const reviewId =
    item.reviewId || item.review_id || item.data?.reviewId || item.data?.review_id || item._id || item.id;
  const isReview =
    ['product-review', 'product_review', 'review'].includes(item.type) || Boolean(productId && reviewId);

  if (!isReview || !productId || !reviewId) return null;

  return {
    _id: String(reviewId),
    productId: String(productId),
    name: item.customerName || item.customer_name || item.name || 'Customer',
    comment: item.comment || item.message || '',
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
  };
};

const AllProducts = ({ navigateTo, productIdToEdit, startCreate = false, detailsOnly = false, returnToDetailsId = '' }) => {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [stockTab, setStockTab] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [counts, setCounts] = useState({ all: 0, in_stock: 0, out_of_stock: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(startCreate);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [liveReviews, setLiveReviews] = useState([]);
  const [seenReviewIds, setSeenReviewIds] = useState(loadSeenReviewIds);
  const [blinkingIds, setBlinkingIds] = useState([]);
  const [savedProductPreview, setSavedProductPreview] = useState(null);
  const { notifications } = useContext(NotificationContext);

  const loadProducts = useCallback(async (targetPage = 1, stockStatus = 'all') => {
    setLoading(true);
    setError('');
    try {
      const { data } = await productAPI.getAdminPage({ page: targetPage, perPage: 20, stockStatus });
      setProducts(data?.data || []);
      setPage(data?.current_page || targetPage);
      setLastPage(data?.last_page || 1);
      setTotal(data?.total || 0);
      if (data?.inventory_counts) setCounts(data.inventory_counts);
    } catch (err) {
      setError(err.response?.data?.message || 'Products could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!creating && !productIdToEdit) loadProducts(1, stockTab);
  }, [creating, productIdToEdit, stockTab, loadProducts]);

  useEffect(() => {
    if (!productIdToEdit) return;
    let active = true;
    setLoading(true);
    productAPI
      .getAdminById(productIdToEdit)
      .then(({ data }) => active && setEditing(data))
      .catch((err) => active && setError(err.response?.data?.message || 'Product could not be loaded.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [productIdToEdit]);

  useEffect(() => {
    if (!Array.isArray(notifications) || !notifications.length) return;
    const incoming = notifications.map(parseReviewNotification).filter(Boolean);
    if (!incoming.length) return;

    setLiveReviews((prev) => {
      const map = new Map(prev.map((r) => [String(r._id), r]));
      incoming.forEach((r) => map.set(r._id, r));
      return [...map.values()];
    });

    const unreadProductIds = incoming
      .filter((r) => !seenReviewIds.includes(String(r._id)))
      .map((r) => String(r.productId));

    if (unreadProductIds.length) {
      setBlinkingIds((prev) => [...new Set([...prev, ...unreadProductIds])]);
    }
  }, [notifications, seenReviewIds]);

  const markProductReviewsSeen = (productId) => {
    const pid = String(productId);
    setBlinkingIds((prev) => prev.filter((id) => String(id) !== pid));
    const ids = liveReviews.filter((r) => String(r.productId) === pid).map((r) => String(r._id));
    if (ids.length) {
      setSeenReviewIds((prev) => {
        const next = [...new Set([...prev, ...ids])];
        saveSeenReviewIds(next);
        return next;
      });
    }
  };

  const openStaffModal = async () => {
    setShowStaffModal(true);
    setLoadingStaff(true);
    setStaffError('');
    try {
      const { data } = await managementAPI.getEmployees('products');
      setStaffList(Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []);
    } catch (err) {
      setStaffError(err.response?.data?.message || 'দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারীর তালিকা লোড করা যায়নি।');
    } finally {
      setLoadingStaff(false);
    }
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
    if (returnToDetailsId) navigateTo(`product-details-${returnToDetailsId}`);
    else if (productIdToEdit) navigateTo('AdminProducts');
  };

  const handleSaved = (savedProduct) => {
    setCreating(false);
    setEditing(null);
    setPage(1);
    setStockTab('all');
    setViewMode('grid');
    setSavedProductPreview(savedProduct?.product || savedProduct?.data?.product || savedProduct?.data || savedProduct);
    if (returnToDetailsId) navigateTo(`product-details-${returnToDetailsId}`);
    else if (productIdToEdit) navigateTo('AdminProducts');
    loadProducts(1, 'all');
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name || 'this product'}"? This cannot be undone.`)) return;
    try {
      setError('');
      await productAPI.delete(product._id);
      await loadProducts(page, stockTab);
    } catch (err) {
      setError(err.response?.data?.message || 'Product could not be deleted.');
    }
  };

  const handleToggleVisibility = async (product) => {
    if (togglingId) return;
    const nextActive = product.is_active === false;
    setTogglingId(String(product._id));
    setError('');
    try {
      await productAPI.update(product._id, { is_active: nextActive });
      setProducts((prev) =>
        prev.map((item) => (String(item._id) === String(product._id) ? { ...item, is_active: nextActive } : item))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Product visibility could not be updated.');
    } finally {
      setTogglingId(null);
    }
  };

  if (creating || editing) {
    return <ProductForm key={editing?._id || 'new-product'} product={editing} onSaved={handleSaved} onCancel={closeForm} />;
  }

  const summaryCards = [
    { key: 'all', label: 'All products', val: counts.all, box: 'border-slate-200 bg-white', text: 'text-slate-500', num: 'text-slate-900' },
    { key: 'in_stock', label: 'In stock', val: counts.in_stock, box: 'border-emerald-200 bg-emerald-50/70', text: 'text-emerald-700', num: 'text-emerald-800' },
    { key: 'out_of_stock', label: 'No stock · Out of stock', val: counts.out_of_stock, box: 'border-rose-200 bg-rose-50/70', text: 'text-rose-700', num: 'text-rose-800' },
  ];

  const tabs = [
    ['all', 'All Products', counts.all],
    ['in_stock', 'In Stock', counts.in_stock],
    ['out_of_stock', 'Out of Stock', counts.out_of_stock],
  ];

  return (
    <section>
      <style>{`
        @keyframes commentBtnMultiBlink {
          0%, 100% { opacity: 1 !important; transform: scale(1.06); background-color: #ef4444 !important; color: #fff !important; box-shadow: 0 0 12px rgba(239, 68, 68, 0.9); }
          20% { opacity: 0.35 !important; transform: scale(0.95); background-color: #f97316 !important; color: #fff !important; box-shadow: 0 0 6px rgba(249, 115, 22, 0.45); }
          40% { opacity: 1 !important; transform: scale(1.1); background-color: #eab308 !important; color: #0f172a !important; box-shadow: 0 0 14px rgba(234, 179, 8, 0.95); }
          60% { opacity: 0.4 !important; transform: scale(0.95); background-color: #10b981 !important; color: #fff !important; box-shadow: 0 0 6px rgba(16, 185, 129, 0.5); }
          80% { opacity: 1 !important; transform: scale(1.08); background-color: #6366f1 !important; color: #fff !important; box-shadow: 0 0 14px rgba(99, 102, 241, 0.95); }
        }
        .comment-count-blinking { animation: commentBtnMultiBlink 1.1s ease-in-out infinite !important; }
      `}</style>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {summaryCards.map((card) => (
          <div key={card.key} className={`rounded-xl border px-4 py-3 shadow-sm ${card.box}`}>
            <p className={`text-xs font-semibold uppercase tracking-wide ${card.text}`}>{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.num}`}>{card.val}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{detailsOnly ? 'Product Details List' : 'All products'}</h1>
          <p className="mt-1 text-sm text-slate-500">{detailsOnly ? 'Open any product to view and customize its details page.' : 'Manage product information, galleries, colours and stock.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!detailsOnly && (
            <>
              <button
                type="button"
                onClick={openStaffModal}
                className="inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                <UsersRound size={17} /> দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারী
              </button>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
              >
                <Plus size={18} />
                <span>Add new product</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter products by stock">
        {tabs.map(([status, label, count]) => {
          const active = stockTab === status;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStockTab(status);
                setPage(1);
              }}
              className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              {label}
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="mb-3 flex justify-end gap-2" role="group" aria-label="Product layout">
        <button
          type="button"
          onClick={() => setViewMode('grid')}
          aria-pressed={viewMode === 'grid'}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${viewMode === 'grid' ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-slate-200 bg-white text-slate-600'}`}
        >
          <LayoutGrid size={16} /> Cards
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          aria-pressed={viewMode === 'list'}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${viewMode === 'list' ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-slate-200 bg-white text-slate-600'}`}
        >
          <List size={16} /> List
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border p-8 text-center text-sm text-slate-500">Loading products…</div>
      ) : viewMode === 'grid' ? (
        products.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {products.map((product) => {
              const reviews = Array.isArray(product.reviews) ? [...product.reviews] : [];
              liveReviews
                .filter((review) => String(review.productId) === String(product._id))
                .forEach((review) => {
                  if (!reviews.some((existing) => String(existing._id) === String(review._id))) reviews.push(review);
                });
              const reviewCount = Math.max(Number(product.reviewsCount || 0), reviews.length);
              const latestReview = reviews[reviews.length - 1];
              const productId = String(product._id);

              return (
                <ProductManagementCard
                  key={product._id}
                  product={product}
                  reviewCount={reviewCount}
                  orderCount={getOrderCount(product)}
                  isBlinking={blinkingIds.includes(productId)}
                  isHidden={product.is_active === false}
                  isToggling={togglingId === productId}
                  onOpenView={() => navigateTo(`product-details-${product._id}`)}
                  onReviewClick={() => {
                    markProductReviewsSeen(product._id);
                    navigateTo(latestReview?._id ? `product-details-${product._id}?review=${latestReview._id}` : `product-details-${product._id}`);
                  }}
                  onToggleVisibility={() => handleToggleVisibility(product)}
                  onEdit={() => setEditing(product)}
                  onDelete={() => handleDelete(product)}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No products found.</div>
        )
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Variants</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">অর্ডার</th>
                <th className="px-4 py-3">মন্তব্য</th>
                <th className="px-4 py-3">দায়িত্বে</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((product) => {
                const thumb = product.images?.[0] || product.colorVariants?.[0]?.images?.[0];
                const openView = () => navigateTo(`product-details-${product._id}`);
                const reviews = Array.isArray(product.reviews) ? [...product.reviews] : [];

                liveReviews
                  .filter((r) => String(r.productId) === String(product._id))
                  .forEach((r) => {
                    if (!reviews.some((ex) => String(ex._id) === String(r._id))) reviews.push(r);
                  });

                const reviewCount = Math.max(Number(product.reviewsCount || 0), reviews.length);
                const latestReview = reviews[reviews.length - 1];
                const isBlinking = blinkingIds.includes(String(product._id));
                const orderCount = getOrderCount(product);
                const isHidden = product.is_active === false;
                const isToggling = togglingId === String(product._id);
                const weightBased = Boolean(product.attributes?.weightBased);

                return (
                  <tr key={product._id}>
                    <td className="w-[260px] max-w-[260px] px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={openView}>
                          {thumb ? (
                            <img src={thumb} alt="" className="h-11 w-11 rounded-lg object-cover" />
                          ) : (
                            <div className="h-11 w-11 rounded-lg bg-slate-100" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={openView}
                            title={product.name || ''}
                            className="block w-full max-w-[180px] truncate text-left font-semibold text-slate-800 hover:text-orange-600 hover:underline"
                          >
                            {product.name}
                          </button>
                          <p className="text-xs text-slate-400">
                            {product.brand || 'No brand'} · {product.sku || 'No SKU'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">৳{Number(product.price || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}{weightBased ? ' / kg' : ''}</td>
                    <td className="px-4 py-3">{product.colorVariants?.length || 0}</td>
                    <td className="px-4 py-3">{weightBased ? `${(Number(product.stock || 0) / 1000).toLocaleString(undefined, { maximumFractionDigits: 3 })} kg` : product.stock}</td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700"
                        title={`${orderCount}টি অর্ডার`}
                      >
                        {orderCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={!reviewCount && !isBlinking}
                        onClick={() => {
                          markProductReviewsSeen(product._id);
                          navigateTo(
                            latestReview?._id ? `product-details-${product._id}?review=${latestReview._id}` : `product-details-${product._id}`
                          );
                        }}
                        className={`rounded-full px-3 py-1 text-sm font-bold transition ${
                          isBlinking
                            ? 'comment-count-blinking cursor-pointer'
                            : 'bg-orange-50 text-orange-700 hover:bg-orange-100 disabled:cursor-default disabled:bg-slate-100 disabled:text-slate-500'
                        }`}
                        title={
                          isBlinking
                            ? 'অপঠিত নতুন কমেন্ট এসেছে! ক্লিক করে পড়ুন'
                            : reviewCount
                            ? 'Open the latest customer comment'
                            : 'No customer comments'
                        }
                      >
                        {reviewCount}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {product.assignedEmployee?.name || <span className="text-slate-400">বরাদ্দ নেই</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <label
                          title={isHidden ? 'Hidden — click to show to customers' : 'Active — click to hide from customers'}
                          className={`relative inline-flex items-center ${isToggling ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}
                        >
                          <input
                            type="checkbox"
                            checked={!isHidden}
                            disabled={Boolean(togglingId)}
                            onChange={() => handleToggleVisibility(product)}
                            aria-label={`${isHidden ? 'Show' : 'Hide'} ${product.name} from customers`}
                            className="peer sr-only"
                          />
                          <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600 peer-focus:ring-4 peer-focus:ring-indigo-500/20" />
                          <span className="absolute left-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4">
                            {isToggling && <LoaderCircle size={11} className="animate-spin text-indigo-600" />}
                          </span>
                        </label>
                        <span className={`text-xs font-semibold ${isHidden ? 'text-slate-500' : 'text-emerald-700'}`}>
                          {isHidden ? 'Hidden' : 'Active'}
                        </span>

                        <button
                          type="button"
                          onClick={openView}
                          title="View product"
                          aria-label={`View ${product.name}`}
                          className="inline-flex items-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(product)}
                          title="Edit"
                          className="rounded-lg border border-orange-200 p-2 text-orange-700 hover:bg-orange-50"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          title="Delete"
                          className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-sm text-slate-600">
            Page {page} of {lastPage} · {total} products
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => loadProducts(page - 1, stockTab)}
              className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => loadProducts(page + 1, stockTab)}
              className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showStaffModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setShowStaffModal(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="responsible-product-staff-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="responsible-product-staff-title" className="text-lg font-bold text-slate-800">
                  দায়িত্বপ্রাপ্ত কর্মকর্তা ও কর্মচারী
                </h2>
                <p className="mt-1 text-sm text-slate-500">প্রোডাক্ট ম্যানেজমেন্টে দায়িত্বপ্রাপ্ত সকল কর্মকর্তা ও কর্মচারী</p>
              </div>
              <button
                type="button"
                onClick={() => setShowStaffModal(false)}
                aria-label="তালিকা বন্ধ করুন"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </header>

            <div className="max-h-[65vh] overflow-y-auto p-5">
              {loadingStaff ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <LoaderCircle size={18} className="animate-spin" /> তালিকা লোড হচ্ছে…
                </div>
              ) : staffError ? (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  {staffError}
                </p>
              ) : staffList.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  প্রোডাক্ট ম্যানেজমেন্টে এখনো কোনো কর্মকর্তা বা কর্মচারী দায়িত্বে নেই।
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-3">নাম</th>
                        <th className="px-4 py-3">পদবি</th>
                        <th className="px-4 py-3">ইমেইল</th>
                        <th className="px-4 py-3">দায়িত্ব</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffList.map((emp) => (
                        <tr key={emp._id || emp.id}>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-800">{emp.name}</span>
                            {emp.username && <span className="mt-0.5 block text-xs text-slate-500">{emp.username}</span>}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{emp.employee_position?.title || emp.job_title || '—'}</td>
                          <td className="px-4 py-3 text-slate-600">{emp.email || '—'}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
                              প্রোডাক্ট ম্যানেজমেন্ট
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {savedProductPreview && (
        <SavedProductPreview
          product={savedProductPreview}
          onContinue={() => setSavedProductPreview(null)}
          onClose={() => setSavedProductPreview(null)}
        />
      )}
    </section>
  );
};

export default AllProducts;