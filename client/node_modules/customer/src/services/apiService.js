// path: src/services/apiService.js


import axios from 'axios';
import { optimizeUploadImage } from '../../../shared/utils/optimizeUploadImage.js';

// à¦¬à§à¦¯à¦¾à¦•à¦à¦¨à§à¦¡ à¦à¦ªà¦¿à¦†à¦‡-à¦à¦° à¦¬à§‡à¦¸ à¦‡à¦‰à¦†à¦°à¦à¦² à¦•à¦¨à¦«à¦¿à¦—à¦¾à¦°à§‡à¦¶à¦¨
const API_BASE_URL = import.meta.env.NEXT_PUBLIC_API_BASE_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const sellerAuthApi = axios.create({
  baseURL: import.meta.env.NEXT_PUBLIC_SELLER_API_BASE_URL || import.meta.env.VITE_SELLER_API_BASE_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

const managementApiBaseUrl = import.meta.env.NEXT_PUBLIC_MANAGEMENT_API_BASE_URL || import.meta.env.VITE_MANAGEMENT_API_BASE_URL || 'http://localhost:8000/api';
const catalogSnapshotBaseUrl = managementApiBaseUrl.replace(/\/api\/?$/, '');
const catalogApi = axios.create({
  baseURL: managementApiBaseUrl,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});
const managementApi = axios.create({
  baseURL: managementApiBaseUrl,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});
const managementApiPrefix = import.meta.env.NEXT_PUBLIC_MANAGEMENT_API_PREFIX || import.meta.env.VITE_MANAGEMENT_API_PREFIX || 'internal-portal-v1';

const getManagementToken = () => {
  if (typeof window === 'undefined') return null;

  const savedUser = window.localStorage.getItem('userInfo');
  const userInfo = savedUser ? JSON.parse(savedUser) : null;
  const token = userInfo?.token
    || userInfo?.access_token
    || window.localStorage.getItem('managementToken');

  return typeof token === 'string' ? token.replace(/^Bearer\s+/i, '').trim() : null;
};

const normalizeCategory = (category) => ({
  ...category,
  id: category._id || category.id,
  _id: category._id || category.id,
  backgroundImage: category.backgroundImage || category.background_image || '',
});

const normalizeEmployeePositionId = (value) => {
  const rawId = String(value ?? '');
  const wrappedNumericId = rawId.trim().match(/^\/?\^?(\d+)\$?\/?i?$/i)?.[1];
  const id = wrappedNumericId || rawId;
  return /^\d+$/.test(id) ? Number(id) : value;
};

const normalizeEmployeePosition = (position) => ({
  ...position,
  id: normalizeEmployeePositionId(position?.id),
});

const normalizeEmployeePositionPayload = (payload) => ({
  ...payload,
  ...(Object.hasOwn(payload || {}, 'employee_position_id')
    ? {
        employee_position_id: (() => {
          const value = payload.employee_position_id;
          const wrappedId = String(value ?? '').trim().match(/^\s*\/?\s*\^?\s*(\d+)\s*\$?\s*\/?\s*i?\s*$/i)?.[1];
          return wrappedId ? Number(wrappedId) : normalizeEmployeePositionId(value);
        })(),
      }
    : {}),
});

const toManagementCategory = ({ backgroundImage, parentCategory, ...categoryData }) => {
  const payload = { ...categoryData };
  if (!Object.hasOwn(payload, 'parent_id') && parentCategory !== undefined) {
    payload.parent_id = parentCategory;
  }
  if (!Object.hasOwn(payload, 'background_image') && backgroundImage !== undefined) {
    payload.background_image = backgroundImage;
  }
  return payload;
};

const normalizeProduct = (product) => {
  const attributes = product.attributes || {};
  const productImages = product.images?.length
    ? product.images
    : attributes.images?.length
      ? attributes.images
      : [];
  const image = product.image_url || product.imageUrl || productImages[0];
  const productId = product.id || product._id;

  return {
    ...product,
    id: productId,
    _id: product._id || productId,
    category_id: product.category_id || product.category?.id || product.category?._id || '',
    brand_id: product.brand_id || product.brand?.id || product.brand?._id || '',
    brand: typeof product.brand === 'object' ? product.brand?.name || '' : product.brand || '',
    reviews: Array.isArray(product.reviews) ? product.reviews : [],
    reviewsCount: Number(product.reviewsCount ?? product.reviews_count ?? product.reviews?.length ?? 0),
    images: productImages.length ? productImages : (image ? [image] : []),
    gallery: (attributes.gallery || product.gallery || productImages.map((url) => ({ url, type: 'image' }))).map((item) => (
      typeof item === 'string' ? { url: item, type: 'image' } : item
    )),
    compareAtPrice: attributes.compareAtPrice ?? '',
    highlights: attributes.highlights || [],
    specifications: attributes.specifications || [],
    colorVariants: (attributes.colorVariants || []).map((variant, index) => ({
      ...variant,
      id: variant.id || variant._id || `${productId}-variant-${index}`,
      images: variant.images || [],
    })),
  };
};

const toManagementProduct = (productData) => {
  const {
    category,
    category_id,
    brand,
    brand_id,
    images,
    gallery,
    compareAtPrice,
    highlights,
    specifications,
    colorVariants,
    attributes,
    ...product
  } = productData;

  return {
    ...product,
    category_id: category_id || (typeof category === 'string' ? category : category?.id || category?._id) || null,
    brand_id: brand_id || (typeof brand === 'string' && brand ? brand : null),
    image_url: product.image_url || images?.[0] || null,
    attributes: {
      ...attributes,
      ...(images ? { images } : {}),
      ...(gallery ? { gallery } : {}),
      ...(compareAtPrice !== undefined ? { compareAtPrice } : {}),
      ...(highlights ? { highlights } : {}),
      ...(specifications ? { specifications } : {}),
      ...(colorVariants ? { colorVariants } : {}),
    },
  };
};

managementApi.interceptors.request.use((config) => {
  const token = getManagementToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// à¦•à§à¦¯à¦¾à¦Ÿà¦¾à¦—à¦°à¦¿ à¦¸à¦®à§à¦ªà¦°à§à¦•à¦¿à¦¤ à¦à¦ªà¦¿à¦†à¦‡ à¦•à¦²
export const categoryAPI = {
  getAll: async ({ signal } = {}) => {
    const response = await catalogApi.get('/catalog/categories', { signal });
    return { ...response, data: (response.data.data || []).map(normalizeCategory) };
  },
  getAllForAdmin: async () => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/categories`);
    return { ...response, data: (response.data.data || []).map(normalizeCategory) };
  },
  reorder: (ids, parentId = null) => managementApi.put(
    `/${managementApiPrefix}/admin/categories/reorder`,
    { ids, parent_id: parentId },
  ),
  create: async (categoryData) => {
    const response = await managementApi.post(
      `/${managementApiPrefix}/admin/categories`,
      toManagementCategory(categoryData),
    );
    return { ...response, data: normalizeCategory(response.data.data) };
  },
  update: async (id, categoryData) => {
    const response = await managementApi.put(
      `/${managementApiPrefix}/admin/categories/${id}`,
      toManagementCategory(categoryData),
    );
    return { ...response, data: normalizeCategory(response.data.data) };
  },
  delete: (id) => managementApi.delete(`/${managementApiPrefix}/admin/categories/${id}`),
};
export const adminSidebarAPI = {
  getAll: async () => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/sidebar-items`);
    return { ...response, data: (response.data.data || []).map((item) => ({ ...item, id: item.id || item._id, _id: item._id || item.id })) };
  },
  create: (item) => managementApi.post(`/${managementApiPrefix}/admin/sidebar-items`, item),
  update: (id, item) => managementApi.put(`/${managementApiPrefix}/admin/sidebar-items/${id}`, item),
  delete: (id) => managementApi.delete(`/${managementApiPrefix}/admin/sidebar-items/${id}`),
};
export const brandAPI = {
  getAll: (category = '') => catalogApi.get(`/catalog/brands${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  getAllForAdmin: async () => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/brands`);
    return { ...response, data: (response.data.data || []).map((brand) => ({
      ...brand,
      id: brand.id || brand._id,
      _id: brand._id || brand.id,
    })) };
  },
  create: async (brandData) => {
    const response = await managementApi.post(`/${managementApiPrefix}/admin/brands`, brandData);
    const brand = response.data.data;
    return { ...response, data: { ...brand, id: brand.id || brand._id, _id: brand._id || brand.id } };
  },
  update: async (id, brandData) => {
    const response = await managementApi.put(`/${managementApiPrefix}/admin/brands/${id}`, brandData);
    const brand = response.data.data;
    return { ...response, data: { ...brand, id: brand.id || brand._id, _id: brand._id || brand.id } };
  },
  delete: (id) => managementApi.delete(`/${managementApiPrefix}/admin/brands/${id}`),
};

// =======================================================
// ðŸ›¡ï¸ Request Interceptor: à¦ªà§à¦°à¦¤à¦¿ à¦°à¦¿à¦•à§‹à§Ÿà§‡à¦¸à§à¦Ÿà§‡à¦° à¦¸à¦¾à¦¥à§‡ à¦…à¦Ÿà§‹à¦®à§‡à¦Ÿà¦¿à¦• JWT Token à¦ªà¦¾à¦ à¦¾à¦¨à§‹
// =======================================================
api.interceptors.request.use(
  (config) => {
    // à¦²à§‹à¦•à¦¾à¦² à¦¸à§à¦Ÿà§‹à¦°à§‡à¦œ à¦¥à§‡à¦•à§‡ à¦‡à¦‰à¦œà¦¾à¦°à§‡à¦° à¦‡à¦¨à¦«à§‹ à¦¨à§‡à¦“à§Ÿà¦¾ (App.jsx-à¦à¦° AuthProvider-à¦à¦° à¦¸à¦¾à¦¥à§‡ à¦¸à¦¿à¦™à§à¦•à¦¡)
    const userInfo = localStorage.getItem('userInfo')
      ? JSON.parse(localStorage.getItem('userInfo')) 
      : null;

    if (userInfo && userInfo.token) {
      config.headers.Authorization = `Bearer ${userInfo.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// =======================================================
// ðŸ”„ Response Interceptor: à§ªà§¦à§§ (à¦Ÿà§‹à¦•à§‡à¦¨ à¦®à§‡à§Ÿà¦¾à¦¦à§‹à¦¤à§à¦¤à§€à¦°à§à¦£) à¦à¦°à¦° à¦¹à§à¦¯à¦¾à¦¨à§à¦¡à¦² à¦•à¦°à¦¾
// =======================================================
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRequest = ['/login', '/register', '/google-auth'].includes(error.config?.url);
    const authorization = error.config?.headers?.Authorization
      || error.config?.headers?.get?.('Authorization');

    if (error.response && error.response.status === 401 && !isAuthRequest && authorization) {
      // à¦Ÿà§‹à¦•à§‡à¦¨ à¦…à¦¬à§ˆà¦§ à¦¬à¦¾ à¦à¦•à§à¦¸à¦ªà¦¾à§Ÿà¦¾à¦°à§à¦¡ à¦¹à¦²à§‡ à¦¸à§à¦¬à§Ÿà¦‚à¦•à§à¦°à¦¿à§Ÿ à¦²à¦—à¦†à¦‰à¦Ÿ à¦•à¦°à§‡ à¦¹à§‹à¦®à¦ªà§‡à¦œà§‡ à¦°à¦¿à¦¡à¦¾à¦‡à¦°à§‡à¦•à§à¦Ÿ à¦•à¦°à¦¾
      localStorage.removeItem('userInfo');
      localStorage.removeItem('managementToken');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// =======================================================
// ðŸ“¦ à¦à¦ªà¦¿à¦†à¦‡ à¦•à¦² à¦«à¦¾à¦‚à¦¶à¦¨à¦¸ (API Call Methods)
// =======================================================
export const authAPI = {
  register: (userData) => api.post('/register', userData),
  googleSignIn: (credential) => api.post('/google-auth', { credential }),
  login: (credentials) => api.post('/login', { ...credentials, role: 'customer' }),
  requestPasswordReset: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (resetData) => api.post('/auth/reset-password', resetData),
  getProfile: () => api.get('/customer/profile'),
  uploadProfilePhoto: async (imageFile) => {
    const optimizedImage = await optimizeUploadImage(imageFile);
    const formData = new FormData();
    formData.append('photo', optimizedImage);
    return api.post('/customer/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  updateProfile: (profileData) => api.patch('/auth/profile', profileData),
  updateShippingAddress: (shippingAddress) => api.patch('/customer/profile/shipping-address', shippingAddress),
};

export const sellerAuthAPI = {
  register: (application) => sellerAuthApi.post('/seller-auth/register', application),
  login: (credentials) => sellerAuthApi.post('/seller-auth/login', credentials),
};

export const employeeAuthAPI = {
  getOfficeLayers: () => managementApi.get('/employee-auth/office-layers'),
  register: (application) => managementApi.post('/employee-auth/register', normalizeEmployeePositionPayload(application)),
};

export const circularApplicationAPI = {
  submit: (application) => api.post('/employee/circular-applications', application),
};

export const managementAuthAPI = {
  getGateway: () => managementApi.get(`/${managementApiPrefix}/auth/gateway`),
  login: (credentials, role = 'admin') => managementApi.post(`/${managementApiPrefix}/auth/login`, { ...credentials, role }),
  exchangeMicrosoftGrant: (code) => managementApi.post(`/${managementApiPrefix}/auth/microsoft/exchange`, { code }),
  getMicrosoftLoginUrl: () => {
    const backendOrigin = new URL(managementApiBaseUrl).origin;
    return `${backendOrigin}/management/${managementApiPrefix}/auth/microsoft`;
  },
};

export const managementAPI = {
  getCustomerAudioAnnouncement: () => managementApi.get(`/${managementApiPrefix}/admin/customer-audio-announcement`),
  saveCustomerAudioAnnouncement: (audioFile, isActive) => {
    const formData = new FormData();
    if (audioFile) formData.append('audio', audioFile);
    formData.append('is_active', isActive ? '1' : '0');
    return managementApi.post(`/${managementApiPrefix}/admin/customer-audio-announcement`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getCircularApplicants: () => managementApi.get(`/${managementApiPrefix}/admin/circular-applications`),
  verifyOfficeControlPassword: (password) => managementApi.post(`/${managementApiPrefix}/admin/office-control/verify-password`, { password }),
  requestOfficeControlPasswordReset: (data) => managementApi.post(`/${managementApiPrefix}/admin/office-control/password-reset/request`, data),
  resetOfficeControlPassword: (data) => managementApi.post(`/${managementApiPrefix}/admin/office-control/password-reset`, data),
  getPayrollDashboard: () => managementApi.get(`/${managementApiPrefix}/admin/payroll/dashboard`),
  getPayrollStructures: () => managementApi.get(`/${managementApiPrefix}/admin/payroll/structures`),
  savePayrollStructure: (data, id) => id
    ? managementApi.put(`/${managementApiPrefix}/admin/payroll/structures/${id}`, normalizeEmployeePositionPayload(data))
    : managementApi.post(`/${managementApiPrefix}/admin/payroll/structures`, normalizeEmployeePositionPayload(data)),
  deletePayrollStructure: (id) => managementApi.delete(`/${managementApiPrefix}/admin/payroll/structures/${id}`),
  getPayrollEmployees: () => managementApi.get(`/${managementApiPrefix}/admin/payroll/employees`),
  assignEmployeeSalary: (data) => managementApi.post(`/${managementApiPrefix}/admin/payroll/employee-salaries`, data),
  promoteEmployeeSalary: (data) => managementApi.post(`/${managementApiPrefix}/admin/payroll/employee-salaries/promote`, data),
  getPayrollCommissionRules: () => managementApi.get(`/${managementApiPrefix}/admin/payroll/commission-rules`),
  savePayrollCommissionRule: (data, id) => id ? managementApi.put(`/${managementApiPrefix}/admin/payroll/commission-rules/${id}`, data) : managementApi.post(`/${managementApiPrefix}/admin/payroll/commission-rules`, data),
  deletePayrollCommissionRule: (id) => managementApi.delete(`/${managementApiPrefix}/admin/payroll/commission-rules/${id}`),
  getPayrollAdjustments: (type) => managementApi.get(`/${managementApiPrefix}/admin/payroll/adjustments`, { params: type ? { type } : {} }),
  createPayrollAdjustment: (data) => managementApi.post(`/${managementApiPrefix}/admin/payroll/adjustments`, data),
  processPayroll: (period) => managementApi.post(`/${managementApiPrefix}/admin/payroll/process`, { period }),
  getPayrollRuns: () => managementApi.get(`/${managementApiPrefix}/admin/payroll/runs`),
  verifyPayrollRun: (id) => managementApi.patch(`/${managementApiPrefix}/admin/payroll/runs/${id}/verify`),
  approvePayrollRun: (id) => managementApi.patch(`/${managementApiPrefix}/admin/payroll/runs/${id}/approve`),
  markPayrollRunPaid: (id) => managementApi.patch(`/${managementApiPrefix}/admin/payroll/runs/${id}/paid`),
  updateAdminAccount: (account) => managementApi.put(`/${managementApiPrefix}/admin/account`, account),
  getFinancialReport: (params) => managementApi.get(
    `/${managementApiPrefix}/admin/financial-report`,
    { params },
  ),
  createFinancialExpense: (expense) => managementApi.post(
    `/${managementApiPrefix}/admin/financial-expenses`,
    expense,
  ),
  deleteFinancialExpense: (id) => managementApi.delete(
    `/${managementApiPrefix}/admin/financial-expenses/${id}`,
  ),
  getFinancialTaxRules: () => managementApi.get(`/${managementApiPrefix}/admin/financial/tax-rules`),
  createFinancialTaxRule: (rule) => managementApi.post(`/${managementApiPrefix}/admin/financial/tax-rules`, rule),
  updateFinancialTaxRule: (id, rule) => managementApi.put(`/${managementApiPrefix}/admin/financial/tax-rules/${id}`, rule),
  deleteFinancialTaxRule: (id) => managementApi.delete(`/${managementApiPrefix}/admin/financial/tax-rules/${id}`),
  getPaymentGateways: () => managementApi.get(`/${managementApiPrefix}/admin/financial/payment-gateways`),
  createPaymentGateway: (gateway) => managementApi.post(`/${managementApiPrefix}/admin/financial/payment-gateways`, gateway),
  updatePaymentGateway: (id, gateway) => managementApi.put(`/${managementApiPrefix}/admin/financial/payment-gateways/${id}`, gateway),
  deletePaymentGateway: (id) => managementApi.delete(`/${managementApiPrefix}/admin/financial/payment-gateways/${id}`),
  getPayouts: () => managementApi.get(`/${managementApiPrefix}/admin/financial/payouts`),
  createPayout: (payout) => managementApi.post(`/${managementApiPrefix}/admin/financial/payouts`, payout),
  updatePayout: (id, payout) => managementApi.put(`/${managementApiPrefix}/admin/financial/payouts/${id}`, payout),
  deletePayout: (id) => managementApi.delete(`/${managementApiPrefix}/admin/financial/payouts/${id}`),
  getCustomers: ({ page = 1, search = '', per_page = 20 } = {}) => managementApi.get(
    `/${managementApiPrefix}/admin/customers`,
    { params: { page, search, per_page } },
  ),
  getEmployees: (type = '', status = '') => managementApi.get(`/${managementApiPrefix}/admin/employees`, {
    params: { all: 1, ...(type ? { type } : {}), ...(status ? { status } : {}) },
  }),
  updateEmployeeStatus: (id, staff_status) => managementApi.patch(`/${managementApiPrefix}/admin/employees/${id}/status`, { staff_status }),
  getProductReviewNotifications: () => managementApi.get(`/${managementApiPrefix}/admin/product-review-notifications`),
  getProductStockNotifications: () => managementApi.get(`/${managementApiPrefix}/admin/product-stock-notifications`),
  getEmployeePositions: async () => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/employee-positions`);
    return { ...response, data: { ...response.data, data: (response.data.data || []).map(normalizeEmployeePosition) } };
  },
  createEmployeePosition: (position) => managementApi.post(`/${managementApiPrefix}/admin/employee-positions`, position),
  updateEmployeePosition: (id, position) => managementApi.put(`/${managementApiPrefix}/admin/employee-positions/${id}`, position),
  deleteEmployeePosition: (id) => managementApi.delete(`/${managementApiPrefix}/admin/employee-positions/${id}`),
  createEmployee: (employee) => managementApi.post(
    `/${managementApiPrefix}/admin/employees`,
    normalizeEmployeePositionPayload(employee),
  ),
  updateEmployee: (id, employee) => managementApi.put(
    `/${managementApiPrefix}/admin/employees/${id}`,
    normalizeEmployeePositionPayload(employee),
  ),
  deleteEmployee: (id) => managementApi.delete(`/${managementApiPrefix}/admin/employees/${id}`),
  getSellerApplications: () => managementApi.get(`/${managementApiPrefix}/admin/seller-applications`),
  reviewSellerApplication: (id, seller_status) => managementApi.patch(`/${managementApiPrefix}/admin/seller-applications/${id}`, { seller_status }),
  getVendors: () => managementApi.get(`/${managementApiPrefix}/admin/vendors`),
  getVendorStores: () => managementApi.get(`/${managementApiPrefix}/admin/vendor-stores`),
  updateVendorStore: (id, store) => managementApi.put(`/${managementApiPrefix}/admin/vendor-stores/${id}`, store),
  getVendorCommissions: () => managementApi.get(`/${managementApiPrefix}/admin/vendor-commissions`),
  updateVendorCommission: (id, commission_rate) => managementApi.put(`/${managementApiPrefix}/admin/vendor-commissions/${id}`, { commission_rate }),
  getEmployeeApplications: (status = 'pending') => managementApi.get(`/${managementApiPrefix}/admin/employee-applications`, { params: { status } }),
  reviewEmployeeApplication: (id, review) => managementApi.patch(
    `/${managementApiPrefix}/admin/employee-applications/${id}`,
    normalizeEmployeePositionPayload(review),
  ),
  resubmitRejectedEmployeeApplication: (id) => managementApi.post(`/${managementApiPrefix}/admin/employee-applications/${id}/resubmit`),
  deleteRejectedEmployeeApplication: (id) => managementApi.delete(`/${managementApiPrefix}/admin/employee-applications/${id}`),
  getOrders: () => managementApi.get(`/${managementApiPrefix}/admin/orders`),
  assignOrder: (id, assigned_employee_id) => managementApi.patch(
    `/${managementApiPrefix}/admin/orders/${id}/assignee`,
    { assigned_employee_id },
  ),
  getProducts: () => managementApi.get(`/${managementApiPrefix}/admin/products`),
  assignProduct: (id, assigned_employee_id) => managementApi.put(
    `/${managementApiPrefix}/admin/products/${id}`,
    { assigned_employee_id },
  ),
  getEmployeeTasks: () => managementApi.get(`/${managementApiPrefix}/employee/tasks`),
  updateEmployeeOrder: (id, status) => managementApi.patch(
    `/${managementApiPrefix}/employee/orders/${id}/status`,
    { status },
  ),
  updateEmployeeProduct: (id, updates) => managementApi.patch(
    `/${managementApiPrefix}/employee/products/${id}`,
    updates,
  ),
};

export const customerAudioAnnouncementAPI = {
  getActive: () => api.get('/customer-audio-announcement'),
};

export const customerAnnouncementAPI = {
  getActive: () => api.get('/storefront/announcement'),
};

export const productAPI = {
  _staticSnapshotRequest: null,
  _staticSnapshotCache: null,
  getBootstrap: async ({ signal } = {}) => {
    const response = await catalogApi.get('/catalog/bootstrap', { signal });
    return {
      ...response,
      data: {
        ...response.data,
        data: {
          ...response.data.data,
          categories: (response.data.data?.categories || []).map(normalizeCategory),
          brands: response.data.data?.brands || [],
          products: {
            ...response.data.data?.products,
            data: (response.data.data?.products?.data || []).map(normalizeProduct),
          },
        },
      },
    };
  },
  getSnapshot: async ({ signal } = {}) => {
    if (productAPI._staticSnapshotCache) return productAPI._staticSnapshotCache;
    if (productAPI._staticSnapshotRequest) {
      return productAPI._staticSnapshotRequest;
    }

    productAPI._staticSnapshotRequest = (async () => {
    let response;
    let payload;
    try {
      response = await catalogApi.get('/catalog/products-snapshot.json', { signal });
      payload = response.data?.data || {};
    } catch (apiError) {
      const staticResponse = await fetch(`${catalogSnapshotBaseUrl}/catalog-snapshots/products.json`, {
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!staticResponse.ok) throw apiError;
      payload = await staticResponse.json();
    }
      const result = {
      ...response,
      data: {
        ...response?.data,
        products: (payload.products || []).map(normalizeProduct),
        categories: (payload.categories || []).map(normalizeCategory),
        productsByCategory: Object.fromEntries(
          Object.entries(payload.productsByCategory || {}).map(([categoryId, products]) => [
            categoryId,
            (products || []).map(normalizeProduct),
          ]),
        ),
      },
      };
      productAPI._staticSnapshotCache = result;
      return result;
    })();
    try {
      return await productAPI._staticSnapshotRequest;
    } finally {
      productAPI._staticSnapshotRequest = null;
    }
  },
  getAll: async (keyword = '', category = '', page = 1, { signal } = {}) => {
    const response = await catalogApi.get('/catalog/products', {
      params: { keyword, category_id: category, page },
      signal,
    });
    return {
      ...response,
      data: {
        ...response.data,
        products: (response.data.data || []).map(normalizeProduct),
      },
    };
  },
  getById: async (id) => {
    try {
      const staticResponse = await fetch(`${catalogSnapshotBaseUrl}/catalog-snapshots/products.json`, {
        headers: { Accept: 'application/json' },
      });
      if (staticResponse.ok) {
        const snapshot = await staticResponse.json();
        const snapshotProduct = (snapshot.products || []).find(
          (product) => String(product._id || product.id) === String(id),
        );
        if (snapshotProduct) {
          return { data: normalizeProduct(snapshotProduct) };
        }
      }
    } catch (snapshotError) {
      // Database API remains the fallback.
    }
    const response = await catalogApi.get(`/catalog/products/${id}`);
    return { ...response, data: normalizeProduct(response.data.data) };
  },
  create: async (productData) => {
    const response = await managementApi.post(
      `/${managementApiPrefix}/admin/products`,
      toManagementProduct(productData),
    );
    return { ...response, data: normalizeProduct(response.data.data) };
  },
  update: async (id, productData) => {
    const response = await managementApi.put(
      `/${managementApiPrefix}/admin/products/${id}`,
      toManagementProduct(productData),
    );
    return { ...response, data: normalizeProduct(response.data.data) };
  },
  getAdminPage: async ({ page = 1, perPage = 20, search = '', stockStatus = 'all' } = {}) => {
    const searchText = String(search || '').trim();
    const response = await managementApi.get(`/${managementApiPrefix}/admin/products`, {
      params: { page, per_page: perPage, stock_status: stockStatus, ...(searchText ? { search: searchText } : {}) },
    });
    return {
      ...response,
      data: {
        ...response.data,
        data: (response.data.data || []).map(normalizeProduct),
      },
    };
  },
  getAdminById: async (id) => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/products/${id}`);
    return { ...response, data: normalizeProduct(response.data.data) };
  },
  delete: (id) => managementApi.delete(`/${managementApiPrefix}/admin/products/${id}`),
  addReview: async (id, reviewData) => {
    const response = await api.post(`/products/${id}/reviews`, reviewData);
    return { ...response, data: normalizeProduct(response.data) };
  },
  replyToReview: async (productId, reviewId, reply) => {
    const response = await managementApi.patch(
      `/${managementApiPrefix}/admin/products/${productId}/reviews/${reviewId}/reply`,
      { reply },
    );
    return { ...response, data: normalizeProduct(response.data) };
  },
  getSellerProducts: () => api.get('/products/seller/my-products'),
  getAllForAdmin: async () => {
    // Keep picker/dashboard callers to one bounded REST request. The catalog page
    // uses getAdminPage for explicit server-side pagination.
    const response = await productAPI.getAdminPage({ page: 1, perPage: 100 });
    return { ...response, data: response.data.data };
  },
};

export const heroSlideAPI = {
  getAll: () => api.get('/hero-slides'),
  getAllForAdmin: () => api.get('/hero-slides?admin=true'),
  create: (slideData) => api.post('/hero-slides', slideData),
  update: (id, slideData) => api.put(`/hero-slides/${id}`, slideData),
  delete: (id) => api.delete(`/hero-slides/${id}`),
  reorder: (ids) => api.put('/hero-slides/reorder', { ids }),
};
export const campaignBannerAPI = {
  getActive: () => api.get('/campaign-banners'),
  getAllForAdmin: () => managementApi.get(`/${managementApiPrefix}/admin/campaign-banners`),
  create: (banner) => managementApi.post(`/${managementApiPrefix}/admin/campaign-banners`, banner),
  update: (id, banner) => managementApi.put(`/${managementApiPrefix}/admin/campaign-banners/${id}`, banner),
  delete: (id) => managementApi.delete(`/${managementApiPrefix}/admin/campaign-banners/${id}`),
};
export const marketingAPI = {
  getCoupons: () => managementApi.get(`/${managementApiPrefix}/admin/marketing/coupons`),
  createCoupon: (coupon) => managementApi.post(`/${managementApiPrefix}/admin/marketing/coupons`, coupon),
  updateCoupon: (id, coupon) => managementApi.put(`/${managementApiPrefix}/admin/marketing/coupons/${id}`, coupon),
  deleteCoupon: (id) => managementApi.delete(`/${managementApiPrefix}/admin/marketing/coupons/${id}`),
  getFlashSales: () => managementApi.get(`/${managementApiPrefix}/admin/marketing/flash-sales`),
  createFlashSale: (sale) => managementApi.post(`/${managementApiPrefix}/admin/marketing/flash-sales`, sale),
  updateFlashSale: (id, sale) => managementApi.put(`/${managementApiPrefix}/admin/marketing/flash-sales/${id}`, sale),
  deleteFlashSale: (id) => managementApi.delete(`/${managementApiPrefix}/admin/marketing/flash-sales/${id}`),
  getMessages: () => managementApi.get(`/${managementApiPrefix}/admin/marketing/messages`),
  createMessage: (message) => managementApi.post(`/${managementApiPrefix}/admin/marketing/messages`, message),
  updateMessage: (id, message) => managementApi.put(`/${managementApiPrefix}/admin/marketing/messages/${id}`, message),
  deleteMessage: (id) => managementApi.delete(`/${managementApiPrefix}/admin/marketing/messages/${id}`),
  getAffiliates: () => managementApi.get(`/${managementApiPrefix}/admin/marketing/affiliates`),
  createAffiliate: (partner) => managementApi.post(`/${managementApiPrefix}/admin/marketing/affiliates`, partner),
  updateAffiliate: (id, partner) => managementApi.put(`/${managementApiPrefix}/admin/marketing/affiliates/${id}`, partner),
  deleteAffiliate: (id) => managementApi.delete(`/${managementApiPrefix}/admin/marketing/affiliates/${id}`),
};
export const couponAPI = {
  validate: (code, subtotal) => api.post('/coupons/validate', { code, subtotal }),
};

export const gmailMarketingAPI = {
  getStatus: () => managementApi.get(`/${managementApiPrefix}/admin/marketing/gmail/status`),
  connect: () => managementApi.post(`/${managementApiPrefix}/admin/marketing/gmail/connect`),
  disconnect: () => managementApi.delete(`/${managementApiPrefix}/admin/marketing/gmail/connect`),
  send: (message) => managementApi.post(`/${managementApiPrefix}/admin/marketing/gmail/send`, message),
};
export const shippingAPI = {
  getZones: () => managementApi.get(`/${managementApiPrefix}/admin/shipping/zones`),
  createZone: (zone) => managementApi.post(`/${managementApiPrefix}/admin/shipping/zones`, zone),
  updateZone: (id, zone) => managementApi.put(`/${managementApiPrefix}/admin/shipping/zones/${id}`, zone),
  deleteZone: (id) => managementApi.delete(`/${managementApiPrefix}/admin/shipping/zones/${id}`),
  getCouriers: () => managementApi.get(`/${managementApiPrefix}/admin/shipping/couriers`),
  createCourier: (courier) => managementApi.post(`/${managementApiPrefix}/admin/shipping/couriers`, courier),
  updateCourier: (id, courier) => managementApi.put(`/${managementApiPrefix}/admin/shipping/couriers/${id}`, courier),
  deleteCourier: (id) => managementApi.delete(`/${managementApiPrefix}/admin/shipping/couriers/${id}`),
  getAgents: () => managementApi.get(`/${managementApiPrefix}/admin/shipping/agents`),
  createAgent: (agent) => managementApi.post(`/${managementApiPrefix}/admin/shipping/agents`, agent),
  updateAgent: (id, agent) => managementApi.put(`/${managementApiPrefix}/admin/shipping/agents/${id}`, agent),
  deleteAgent: (id) => managementApi.delete(`/${managementApiPrefix}/admin/shipping/agents/${id}`),
};
export const cmsAPI = {
  getPages: () => managementApi.get(`/${managementApiPrefix}/admin/cms/pages`),
  createPage: (page) => managementApi.post(`/${managementApiPrefix}/admin/cms/pages`, page),
  updatePage: (id, page) => managementApi.put(`/${managementApiPrefix}/admin/cms/pages/${id}`, page),
  deletePage: (id) => managementApi.delete(`/${managementApiPrefix}/admin/cms/pages/${id}`),
  getBlogPosts: () => managementApi.get(`/${managementApiPrefix}/admin/cms/blog-posts`),
  createBlogPost: (post) => managementApi.post(`/${managementApiPrefix}/admin/cms/blog-posts`, post),
  updateBlogPost: (id, post) => managementApi.put(`/${managementApiPrefix}/admin/cms/blog-posts/${id}`, post),
  deleteBlogPost: (id) => managementApi.delete(`/${managementApiPrefix}/admin/cms/blog-posts/${id}`),
  getMediaAssets: () => managementApi.get(`/${managementApiPrefix}/admin/cms/media-assets`),
  createMediaAsset: (asset) => managementApi.post(`/${managementApiPrefix}/admin/cms/media-assets`, asset),
  deleteMediaAsset: (id) => managementApi.delete(`/${managementApiPrefix}/admin/cms/media-assets/${id}`),
  getThemeSettings: () => managementApi.get(`/${managementApiPrefix}/admin/cms/theme-settings`),
  updateThemeSettings: (settings) => managementApi.put(`/${managementApiPrefix}/admin/cms/theme-settings`, settings),
};
export const staffWorkspaceAPI = {
  getRecords: (moduleKey) => managementApi.get(`/${managementApiPrefix}/admin/staff-workspace/records`, { params: { module_key: moduleKey } }),
  createRecord: (record) => managementApi.post(`/${managementApiPrefix}/admin/staff-workspace/records`, record),
  updateRecord: (id, record) => managementApi.put(`/${managementApiPrefix}/admin/staff-workspace/records/${id}`, record),
  deleteRecord: (id) => managementApi.delete(`/${managementApiPrefix}/admin/staff-workspace/records/${id}`),
};
export const inventoryAPI = {
  getWarehouses: () => managementApi.get(`/${managementApiPrefix}/admin/inventory/warehouses`),
  createWarehouse: (data) => managementApi.post(`/${managementApiPrefix}/admin/inventory/warehouses`, data),
  updateWarehouse: (id, data) => managementApi.put(`/${managementApiPrefix}/admin/inventory/warehouses/${id}`, data),
  deleteWarehouse: (id) => managementApi.delete(`/${managementApiPrefix}/admin/inventory/warehouses/${id}`),
  getSuppliers: () => managementApi.get(`/${managementApiPrefix}/admin/inventory/suppliers`),
  createSupplier: (data) => managementApi.post(`/${managementApiPrefix}/admin/inventory/suppliers`, data),
  updateSupplier: (id, data) => managementApi.put(`/${managementApiPrefix}/admin/inventory/suppliers/${id}`, data),
  deleteSupplier: (id) => managementApi.delete(`/${managementApiPrefix}/admin/inventory/suppliers/${id}`),
  getPurchaseOrders: () => managementApi.get(`/${managementApiPrefix}/admin/inventory/purchase-orders`),
  createPurchaseOrder: (data) => managementApi.post(`/${managementApiPrefix}/admin/inventory/purchase-orders`, data),
  receivePurchaseOrder: (id) => managementApi.patch(`/${managementApiPrefix}/admin/inventory/purchase-orders/${id}/receive`),
  cancelPurchaseOrder: (id) => managementApi.patch(`/${managementApiPrefix}/admin/inventory/purchase-orders/${id}/cancel`),
  getWarehouseStocks: () => managementApi.get(`/${managementApiPrefix}/admin/inventory/warehouse-stocks`),
  getStockTransfers: () => managementApi.get(`/${managementApiPrefix}/admin/inventory/transfers`),
  createStockTransfer: (data) => managementApi.post(`/${managementApiPrefix}/admin/inventory/transfers`, data),
};

export const giftAPI = {
  getAll: () => api.get('/gifts'),
  getStaticSnapshot: async ({ signal } = {}) => {
    const staticBaseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    const response = await fetch(`${staticBaseUrl}/catalog-snapshots/gifts.json`, {
      signal,
      headers: { Accept: 'application/json' },
      cache: 'no-cache',
    });
    if (!response.ok) throw new Error(`Static gift snapshot returned ${response.status}`);
    const payload = await response.json();
    return { data: payload.gifts || [] };
  },
  getAllForAdmin: () => api.get('/gifts/admin/all'),
  create: (giftData) => api.post('/gifts', giftData),
  update: (id, giftData) => api.put(`/gifts/${id}`, giftData),
  delete: (id) => api.delete(`/gifts/${id}`),
  reorder: (ids) => api.put('/gifts/reorder', { ids }),
  addReview: (id, reviewData) => api.post(`/gifts/${id}/reviews`, reviewData),
  order: (id, orderData) => api.post(`/gifts/${id}/order`, orderData),
};
const normalizeOrder = (order) => {
  const status = {
    pending: 'Pending',
    confirmed: 'Pending',
    processing: 'Processing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    completed: 'Completed',
    cancelled: 'Cancelled',
  }[String(order.status || '').toLowerCase()] || order.status;
  const shippingAddress = {
    address: order.shipping_address || '',
    city: order.shipping_city || '',
    phone: order.shipping_phone || '',
  };
  const items = (order.items || []).map((item) => ({
    product: item.product_id,
    name: item.product_name,
    qty: item.quantity,
    price: Number(item.unit_price),
    variantId: item.variant_id || null,
    variantLabel: item.variant_label || null,
    unit: item.unit || 'piece',
  }));
  const id = String(order.id ?? order._id ?? '');
  const total = Number(order.total ?? order.grandTotal ?? 0);

  return {
    ...order,
    _id: id,
    orderNumber: order.order_number || id,
    orderStatus: status,
    orderType: order.order_type || order.orderType || 'customer',
    orderItems: items,
    shippingAddress,
    grandTotal: total,
    subtotal: Number(order.subtotal ?? total),
    deliveryCharge: Number(order.delivery_charge ?? order.deliveryCharge ?? 0),
    couponCode: order.coupon_code || order.couponCode || null,
    couponDiscount: Number(order.coupon_discount ?? order.couponDiscount ?? 0),
    taxAmount: Number(order.tax_amount ?? order.taxAmount ?? 0),
    paymentMethod: order.payment_method || 'COD',
    paymentStatus: order.payment_method === 'COD' ? 'Cash on delivery' : 'Payment pending',
    user: order.user ? { ...order.user, phone: order.user.phone || order.shipping_phone } : order.user,
    createdAt: order.created_at || order.createdAt,
  };
};

const normalizeOrderCollection = (response) => ({
  ...response,
  data: (response.data?.data || []).map(normalizeOrder),
});

export const orderAPI = {
  create: async (orderData) => {
    const response = await api.post('/customer/orders', orderData);
    return { ...response, data: normalizeOrder(response.data.data) };
  },
  createChallan: (challanData) => api.post('/orders/challan', challanData),
  getMyOrders: async () => {
    const response = await api.get('/customer/orders');
    return normalizeOrderCollection(response);
  },
  getById: async (id) => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/orders/${id}`);
    return { ...response, data: normalizeOrder(response.data.data) };
  },
  deleteForAdmin: (id) => managementApi.delete(`/${managementApiPrefix}/admin/orders/${id}`),
  updateStatus: async (id, statusData) => {
    const statusMap = {
      Pending: 'confirmed',
      Processing: 'processing',
      Shipped: 'shipped',
      Delivered: 'delivered',
      Completed: 'completed',
      Cancelled: 'cancelled',
    };
    const status = statusMap[statusData.orderStatus] || statusData.orderStatus;
    const response = await managementApi.patch(`/${managementApiPrefix}/admin/orders/${id}/status`, { status });
    return { ...response, data: normalizeOrder(response.data.data) };
  },
  confirmReceived: async (id) => {
    const response = await api.patch(`/customer/orders/${id}/received`);
    return { ...response, data: normalizeOrder(response.data.data) };
  },
  getSellerOrders: () => api.get('/orders/seller/all'),
  getAllForAdmin: async () => {
    const response = await managementApi.get(`/${managementApiPrefix}/admin/orders`);
    return normalizeOrderCollection(response);
  },
  getAllChallansForAdmin: () => api.get('/orders/admin/challans'),
};

export const paymentAPI = {
  initSSLCommerz: (orderId) => api.post('/payment/init', { orderId }),
};

export const wishlistAPI = {
  getBySession: async (sessionId) => {
    const response = await api.get(`/wishlist/${sessionId}`);
    return { ...response, data: { ...response.data, items: (response.data.items || []).map(normalizeProduct) } };
  },
  toggle: async (sessionId, productId) => {
    const response = await api.post(`/wishlist/${sessionId}`, { productId });
    return { ...response, data: { ...response.data, items: (response.data.items || []).map(normalizeProduct) } };
  },
};

export const chatAPI = {
  getAll: () => api.get('/conversations'),
  getMy: () => api.get('/conversations/my'),
  create: (conversationData) => api.post('/conversations', conversationData),
  getById: (id, since) => api.get(`/conversations/${id}`, { params: since ? { since } : {} }),
  sendMessage: (id, messageData) => api.post(`/conversations/${id}/messages`, messageData),
  updateMessage: (conversationId, messageIndex, messageData) => api.put(`/conversations/${conversationId}/messages/${messageIndex}`, messageData),
  deleteMessage: (conversationId, messageIndex) => api.delete(`/conversations/${conversationId}/messages/${messageIndex}`),
  forwardMessage: (conversationId, messageIndex, targetConversationId) => api.post(`/conversations/${conversationId}/messages/${messageIndex}/forward`, { targetConversationId }),
  getAdminNotifications: () => api.get('/conversations/admin/notifications'),
  markAdminNotificationsRead: (conversationId) => api.patch('/conversations/admin/notifications/read', { conversationId }),
  getCustomerNotifications: () => api.get('/conversations/customer/notifications'),
  markCustomerNotificationsRead: (conversationId) => api.patch('/conversations/customer/notifications/read', { conversationId }),
};

export const notificationAPI = {
  getNotifications: () => api.get('/notifications'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
};

// à¦«à¦¾à¦‡à¦² à¦†à¦ªà¦²à§‹à¦¡ à¦¸à¦¾à¦°à§à¦­à¦¿à¦¸ (à¦•à¦¾à¦¸à§à¦Ÿà¦® à¦®à¦¾à¦²à§à¦Ÿà¦¿à¦ªà¦¾à¦°à§à¦Ÿ à¦¹à§‡à¦¡à¦¾à¦° à¦¸à¦¹)
export const uploadAPI = {
  uploadImage: async (imageFile) => {
    const optimizedImage = await optimizeUploadImage(imageFile);
    const formData = new FormData();
    formData.append('image', optimizedImage);
    return managementApi.post(`/${managementApiPrefix}/admin/uploads`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  uploadProductMedia: async (file) => {
    const optimizedFile = await optimizeUploadImage(file);
    const formData = new FormData();
    formData.append('media', optimizedFile);
    return managementApi.post(`/${managementApiPrefix}/admin/uploads/product-media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default api;
