'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownToLine, ArrowRight, Boxes, Building2, Check, CircleDollarSign,
  ClipboardList, FileText, Headset, Megaphone, Package, RefreshCw, Search,
  Settings2, ShieldCheck, ShoppingCart, Truck, Users, Warehouse,
} from 'lucide-react';
import { orderAPI, productAPI } from '../../services/apiService';
import { AdminMarketingDashboard, MarketingListPage } from '../../app/Marketing/Pages';
import { AdminShippingDashboard, ShippingWorkspace } from '../../app/Shipping/Pages';
import { AdminCMSDashboard, CMSWorkspace } from '../../app/CMS/Pages';
import { VendorManagementDashboard, VendorWorkspace } from '../../app/Seller-Multi-Vendor/VendorManagementPages';
import AdminSupportDashboard from '../../app/Support&Reputation/AdminSupportDashboard';
import FinancialDashboard from '../../app/OfficerControl/FinancialAccounting/DashboardPage';
import TransactionsPage from '../../app/OfficerControl/FinancialAccounting/TransactionsPage';
import ExpenseManagerPage from '../../app/OfficerControl/FinancialAccounting/ExpenseManagerPage';
import TaxSettingsPage from '../../app/OfficerControl/FinancialAccounting/TaxSettingsPage';
import PaymentGatewaysPage from '../../app/OfficerControl/FinancialAccounting/PaymentGatewaysPage';
import PayoutsPage from '../../app/OfficerControl/FinancialAccounting/PayoutsPage';
import { AdminInventoryDashboard, InventoryWorkspace } from '../../app/E-commerceSystems/Inventory&Warehousing/AdminInventoryPages';

const modulePages = {
  MyShop: { title: 'E-commerce Systems', group: 'Store operations', description: 'Manage the daily workspaces that keep the storefront running.', icon: ShoppingCart, links: [['AdminProducts', 'Products & catalog'], ['admin-orders', 'Orders & fulfilment'], ['AdminCustomers', 'Customer accounts'], ['Financial', 'Finance & expenses']] },
  Product: { title: 'Product Management', group: 'Catalog', description: 'Manage products, catalog structure, variants, and bulk data.', icon: Package, links: [['AdminProducts', 'All products'], ['ProductDetailsList', 'Product details list'], ['Product Add', 'Add a product'], ['CategoryAdd', 'Categories'], ['BrandAdd', 'Brands'], ['Attributes', 'Attributes & variants'], ['BulkImport', 'Bulk import / export']] },
  Attributes: { title: 'Attributes & Variants', group: 'Product management', description: 'Product options such as colour, gallery images, specifications, and variant stock are managed in the product editor.', icon: Settings2, links: [['AdminProducts', 'Open product catalog'], ['Product Add', 'Create product']] },
  BulkImport: { title: 'Bulk Import / Export', group: 'Product management', description: 'Download your current product catalog or import products from a CSV file.', icon: ArrowDownToLine, feature: 'bulk', links: [['AdminProducts', 'Open product catalog']] },
  Order: { title: 'Order Management', group: 'Store operations', description: 'Review order progress, fulfilment work, challans, returns, and abandoned checkouts.', icon: ClipboardList, links: [['admin-orders', 'Order list'], ['admin-challans', 'Challan list'], ['AdminReturns', 'Returns & refunds'], ['AbandonedCarts', 'Abandoned carts']] },
  AdminReturns: { title: 'Returns & Refunds', group: 'Order management', description: 'Review orders whose status indicates a return or refund and continue handling them from order management.', icon: RefreshCw, feature: 'returns', links: [['admin-orders', 'Open order management'], ['admin-challans', 'Delivery challans']] },
  AbandonedCarts: { title: 'Abandoned Carts', group: 'Order management', description: 'A recovery workspace for carts that have not yet become orders.', icon: ShoppingCart, links: [['AdminCustomers', 'Customer accounts'], ['admin-orders', 'Orders']] },
  Inventory: { title: 'Inventory Management', group: 'Supply chain', description: 'Monitor stock, warehouses, supplier orders, and product transfers.', icon: Warehouse, links: [['StockOverview', 'Stock overview'], ['Warehouses', 'Warehouses'], ['PurchaseOrders', 'Purchase orders'], ['Suppliers', 'Suppliers'], ['StockTransfer', 'Stock transfers']] },
  StockOverview: { title: 'Stock Overview', group: 'Inventory', description: 'Live product quantities from the catalog, with out-of-stock and low-stock products highlighted.', icon: Boxes, feature: 'stock', links: [['AdminProducts', 'Manage products'], ['Warehouses', 'Warehouse balances'], ['PurchaseOrders', 'Receive stock'], ['StockTransfer', 'Transfer stock']] },
  Warehouses: { title: 'Warehouse Management', group: 'Inventory', description: 'Warehouse operations workspace. Product stock is currently stored in the shared catalog inventory.', icon: Building2, links: [['StockOverview', 'View current stock'], ['AdminProducts', 'Manage products']] },
  PurchaseOrders: { title: 'Purchase Orders', group: 'Inventory', description: 'Plan replenishment for products that are running low or are out of stock.', icon: ClipboardList, links: [['StockOverview', 'Review low stock'], ['Suppliers', 'Supplier directory'], ['AdminProducts', 'Update product stock']] },
  Suppliers: { title: 'Suppliers', group: 'Inventory', description: 'Supplier directory workspace for coordinating product replenishment.', icon: Users, links: [['PurchaseOrders', 'Plan a purchase order'], ['AdminProducts', 'Product catalog']] },
  StockTransfer: { title: 'Stock Transfer', group: 'Inventory', description: 'Move product quantities between warehouse locations and review transfer history.', icon: RefreshCw, links: [['Warehouses', 'Warehouse balances'], ['StockOverview', 'Product stock']] },
  Financial: { title: 'Financial Accounting', group: 'Finance & accounts', description: 'Review sales, costs, expenses, payment records, tax rules, and payouts.', icon: CircleDollarSign, links: [['Transactions', 'Transactions ledger'], ['PaymentGateways', 'Payment gateways'], ['TaxSettings', 'Tax rules'], ['ExpenseManager', 'Expense manager'], ['Payouts', 'Vendor & staff payouts']] },
  Transactions: { title: 'Transactions Ledger', group: 'Finance', description: 'Review completed sales and recorded expenses.', icon: CircleDollarSign, links: [['ExpenseManager', 'Manage expenses'], ['PaymentGateways', 'Payment gateways']] },
  ExpenseManager: { title: 'Expense Management', group: 'Finance', description: 'Record operating expenses and review expense totals.', icon: CircleDollarSign, links: [['Transactions', 'Transactions ledger']] },
  PaymentGateways: { title: 'Payment Gateway Records', group: 'Finance', description: 'Maintain gateway identifiers, environment, and credentials.', icon: CircleDollarSign, links: [['Transactions', 'Transactions ledger']] },
  TaxSettings: { title: 'Tax & VAT Rules', group: 'Finance', description: 'Maintain tax rates and jurisdictions.', icon: FileText, links: [['Transactions', 'Transactions ledger']] },
  Payouts: { title: 'Vendor & Staff Payouts', group: 'Finance', description: 'Maintain payable amounts, references, and payout status.', icon: CircleDollarSign, links: [['Transactions', 'Transactions ledger']] },
  VendorManagement: { title: 'Seller / Vendor Management', group: 'Marketplace operations', description: 'Review applications and manage approved vendor stores, commissions, and payouts.', icon: Users, links: [['VendorList', 'Approved vendors'], ['VendorRequests', 'Pending approvals'], ['VendorCommissions', 'Commissions & payouts'], ['VendorStores', 'Store settings']] },
  VendorList: { title: 'Approved Vendors', group: 'Marketplace', description: 'View approved seller accounts and their vendor contacts.', icon: Users, links: [['VendorStores', 'Manage stores'], ['VendorCommissions', 'Commission rates']] },
  VendorRequests: { title: 'Pending Vendor Approvals', group: 'Marketplace', description: 'Review seller registration requests.', icon: Users, links: [['VendorList', 'Approved vendors']] },
  VendorCommissions: { title: 'Vendor Commissions & Payouts', group: 'Marketplace finance', description: 'Set vendor commission rates and manage recorded payouts.', icon: CircleDollarSign, links: [['Payouts', 'Open payout register'], ['VendorList', 'Approved vendors']] },
  VendorStores: { title: 'Vendor Store Settings', group: 'Marketplace', description: 'Manage vendor storefront names and support contacts.', icon: Users, links: [['VendorList', 'Vendor directory']] },
  Customer: { title: 'Customer Management', group: 'Customers', description: 'Manage customer accounts, segments, and support history.', icon: Users, links: [['AdminCustomers', 'Customer list'], ['CustomerGroups', 'Customer groups']] },
  CustomerGroups: { title: 'Customer Groups', group: 'Customers', description: 'Customer segmentation workspace. The current customer API provides account records but no saved group definitions.', icon: Users, links: [['AdminCustomers', 'Browse customers'], ['Coupons', 'Create a promotion']] },
  Marketing: { title: 'Marketing & Promotions', group: 'Growth', description: 'Manage customer entry notices, discount banners, gift offers, and campaign workspaces.', icon: Megaphone, links: [['Coupons', 'Coupons & discounts'], ['FlashSales', 'Flash sales'], ['EmailSMS', 'Email & SMS'], ['AdminHeroSlides', 'Customer entry banners'], ['AdminGifts', 'Gift offers']] },
  Coupons: { title: 'Coupons & Discounts', group: 'Marketing', description: 'Promotion workspace for planning coupon codes and discount campaigns.', icon: Megaphone, links: [['FlashSales', 'Flash sales'], ['AdminGifts', 'Gift offers'], ['AdminHeroSlides', 'Customer entry banners']] },
  FlashSales: { title: 'Flash Sales & Campaigns', group: 'Marketing', description: 'Campaign workspace for time-limited promotions. Product prices and stock remain managed in the catalog.', icon: Activity, links: [['AdminProducts', 'Choose products'], ['Coupons', 'Coupons & discounts'], ['AdminHeroSlides', 'Customer entry banners']] },
  EmailSMS: { title: 'Email & SMS Broadcast', group: 'Marketing', description: 'Connect Gmail, select customers, and send individual email messages.', icon: Megaphone, links: [['AdminCustomers', 'Customer list'], ['SupportTickets', 'Support inbox']] },
  CMS: { title: 'Content Management', group: 'Storefront', description: 'Manage the catalog content, banners, media, and informational pages.', icon: FileText, links: [['CategoryAdd', 'Categories'], ['BrandAdd', 'Brands'], ['AdminHeroSlides', 'Customer entry banners'], ['StaticPages', 'Static pages'], ['Blogs', 'Blog management'], ['MediaLibrary', 'Media library']] },
  StaticPages: { title: 'Static Pages', group: 'Content management', description: 'Workspace for informational storefront pages such as About, Contact, and policies.', icon: FileText, links: [['CMS', 'Content workspace']] },
  Blogs: { title: 'Blog Management', group: 'Content management', description: 'Editorial workspace for publishing store news and product guides.', icon: FileText, links: [['MediaLibrary', 'Media library'], ['CMS', 'Content workspace']] },
  MediaLibrary: { title: 'Media Library', group: 'Content management', description: 'Images used in products, banners, and gift offers are managed within their respective editors.', icon: Package, links: [['AdminProducts', 'Product images'], ['AdminHeroSlides', 'Banner images'], ['AdminGifts', 'Gift images']] },
  Shipping: { title: 'Shipping & Logistics', group: 'Fulfilment', description: 'Manage delivery zones, couriers, agents, orders, and challans.', icon: Truck, links: [['admin-orders', 'Orders & fulfilment'], ['admin-challans', 'Delivery challans'], ['ShippingZones', 'Delivery zones'], ['CourierAPI', 'Courier partner setup'], ['DeliveryAgents', 'Delivery agents']] },
  ShippingZones: { title: 'Delivery Zones & Rates', group: 'Shipping', description: 'Manage service areas, delivery fees, and estimates.', icon: Truck, links: [['CourierAPI', 'Courier partner setup'], ['DeliveryAgents', 'Delivery agents'], ['admin-orders', 'Review orders']] },
  CourierAPI: { title: 'Courier Partner API', group: 'Shipping', description: 'Configure courier provider endpoints and environments.', icon: Truck, links: [['admin-challans', 'Manage challans'], ['admin-orders', 'Orders']] },
  CourierIntegration: { title: 'Courier Partner API', group: 'Shipping', description: 'Configure courier provider endpoints and environments.', icon: Truck, links: [['admin-challans', 'Manage challans'], ['admin-orders', 'Orders']] },
  DeliveryAgents: { title: 'Delivery Agents', group: 'Shipping', description: 'Manage delivery agent contacts, service zones, and availability.', icon: Users, links: [['ShippingZones', 'Delivery zones'], ['admin-orders', 'Orders']] },
  SupportReviews: { title: 'Support & Reviews', group: 'Customer care', description: 'Open customer conversations and review product feedback.', icon: Headset, links: [['LiveChat', 'Live chat inbox'], ['ProductReviews', 'Product reviews']] },
  ProductReviews: { title: 'Product Reviews', group: 'Customer care', description: 'Review customer feedback and reply from the product review panel.', icon: Check, feature: 'reviews', links: [['SupportReviews', 'Support dashboard'], ['LiveChat', 'Live chat inbox']] },
  SupportTickets: { title: 'Support Tickets', group: 'Customer care', description: 'Customer conversations are handled in the support inbox.', icon: Headset, links: [['AdminChat', 'Open support inbox'], ['AdminCustomers', 'Customer accounts']] },
  AdminSettings: { title: 'Settings & Security', group: 'Administration', description: 'Manage account security and review the configuration workspaces available for this store.', icon: ShieldCheck, links: [['GeneralSettings', 'General settings'], ['RolesPermissions', 'Roles & permissions'], ['ActivityLogs', 'Activity logs'], ['SEOSettings', 'SEO & pixels'], ['admin-account-settings', 'Admin account security']] },
  GeneralSettings: { title: 'General Settings', group: 'Settings & security', description: 'Store profile and security settings. Update your admin login details in Account Settings.', icon: Settings2, links: [['admin-account-settings', 'Account & password'], ['RolesPermissions', 'Roles & permissions'], ['SEOSettings', 'SEO & pixels']] },
  RolesPermissions: { title: 'Roles & Permissions', group: 'Settings & security', description: 'Employee job permissions and position capacity are managed from Account Session.', icon: ShieldCheck, links: [['AdminAccountSession', 'Employee accounts'], ['AdminEmployeePositions', 'Positions & permissions'], ['AdminStaffAssignments', 'Staff assignments']] },
  ActivityLogs: { title: 'Activity Logs', group: 'Settings & security', description: 'Recent operational records are available in their corresponding order, finance, and staff workspaces.', icon: Activity, links: [['admin-orders', 'Order activity'], ['Financial', 'Financial activity'], ['AdminStaffOverview', 'Staff activity']] },
  SEOSettings: { title: 'SEO & Pixels', group: 'Settings & security', description: 'Storefront content and tracking configuration workspace.', icon: Settings2, links: [['CMS', 'Storefront content'], ['AdminHeroSlides', 'Customer entry banners']] },
};

const normalizeTab = (tab = '') => {
  if (modulePages[tab]) return tab;
  const parts = tab.split('-');
  if (['main', 'sub', 'deep', 'prod'].includes(parts[0])) {
    const candidate = parts[parts.length - 1];
    if (modulePages[candidate]) return candidate;
  }
  return tab;
};

const buttonClass = 'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-orange-300 hover:text-orange-700';

function ModuleHeader({ page }) {
  const Icon = page.icon;
  return <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white sm:p-8"><div className="absolute -right-8 -top-12 h-48 w-48 rounded-full bg-orange-500/10 blur-2xl" /><div className="relative flex items-start gap-4"><div className="rounded-2xl border border-white/10 bg-white/10 p-3"><Icon size={25} /></div><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-300">{page.group}</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">{page.title}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{page.description}</p></div></div></header>;
}

function QuickLinks({ links, navigateTo }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{links.map(([id, label]) => <button type="button" key={`${id}-${label}`} onClick={() => navigateTo(id)} className={`${buttonClass} justify-between text-left`}><span>{label}</span><ArrowRight size={16} className="shrink-0 text-orange-500" /></button>)}</div>;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function csvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function BulkImportPage({ page, navigateTo }) {
  const [products, setProducts] = useState([]);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);
  const loadProducts = useCallback(async () => {
    try { const result = await productAPI.getAllForAdmin(); setProducts(result.data || []); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Product catalog could not be loaded.'); }
  }, []);
  useEffect(() => { loadProducts(); }, [loadProducts]);
  const download = () => {
    const columns = ['name', 'price', 'stock', 'sku', 'description', 'image_url'];
    const data = [columns.join(','), ...products.map((product) => columns.map((key) => csvCell(product[key])).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'amarbazar-products.csv'; anchor.click(); URL.revokeObjectURL(url);
  };
  const readFile = async (file) => {
    if (!file) return;
    setError(''); setNotice(''); setRows([]); setFileName(file.name);
    try {
      const parsed = csvRows(await file.text());
      if (parsed.length < 2) throw new Error('CSV must include a header row and at least one product.');
      const headers = parsed[0].map((value, index) => (index === 0 ? value.replace(/^\uFEFF/, '') : value).toLowerCase());
      const requiredHeaders = ['name', 'price', 'stock'];
      const missing = requiredHeaders.filter((header) => !headers.includes(header));
      if (missing.length) throw new Error(`Required columns missing: ${missing.join(', ')}.`);
      const dataRows = parsed.slice(1).map((cells, index) => {
        const record = Object.fromEntries(headers.map((header, cellIndex) => [header, cells[cellIndex] || '']));
        const issues = [];
        if (!record.name) issues.push('Name required');
        if (!Number.isInteger(Number(record.price)) || Number(record.price) < 0) issues.push('Price must be a whole number');
        if (!Number.isInteger(Number(record.stock)) || Number(record.stock) < 0) issues.push('Stock must be a whole number');
        return { ...record, rowNumber: index + 2, issues };
      });
      setRows(dataRows);
      if (dataRows.some((row) => row.issues.length)) setError('Fix invalid rows in the CSV and upload it again. No products have been created yet.');
    } catch (fileError) { setError(fileError.message || 'This file could not be read as a product CSV.'); }
  };
  const importRows = async () => {
    const invalid = rows.filter((row) => row.issues.length);
    if (!rows.length || invalid.length) return;
    setBusy(true); setError(''); setNotice('');
    let imported = 0;
    const failures = [];
    for (const row of rows) {
      try {
        await productAPI.create({ name: row.name, price: Number(row.price), stock: Number(row.stock), sku: row.sku || undefined, description: row.description || '', image_url: row.image_url || undefined });
        imported += 1;
      } catch (requestError) { failures.push(`Row ${row.rowNumber}: ${requestError.response?.data?.message || 'could not be saved'}`); }
    }
    setBusy(false);
    if (failures.length) setError(`${imported} products imported. ${failures.slice(0, 4).join(' ')}`);
    else setNotice(`${imported} products imported successfully.`);
    if (imported) { setRows([]); setFileName(''); if (fileRef.current) fileRef.current.value = ''; await loadProducts(); }
  };
  return <section className="space-y-6"><ModuleHeader page={page} />{error && <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}{notice && <div role="status" className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</div>}<div className="grid gap-4 lg:grid-cols-2"><article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><span className="rounded-xl bg-blue-50 p-3 text-blue-700"><ArrowDownToLine /></span><div><h2 className="font-bold text-slate-800">Export catalog</h2><p className="mt-1 text-sm text-slate-500">Download {products.length} current products in a CSV file.</p></div></div><button type="button" onClick={download} disabled={!products.length} className="mt-5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Download CSV</button></article><article className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-800">Import products</h2><p className="mt-1 text-sm text-slate-500">CSV needs <code>name</code>, <code>price</code>, and <code>stock</code>. Optional columns: sku, description, image_url.</p><label className="mt-4 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600 hover:border-orange-400"><ArrowDownToLine className="mb-2 text-orange-500" />{fileName || 'Choose a CSV file'}<input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => readFile(event.target.files?.[0])} /></label></article></div>{rows.length > 0 && <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="font-bold">Import preview</h2><p className="text-sm text-slate-500">{rows.length} rows · {rows.filter((row) => !row.issues.length).length} ready</p></div><button type="button" disabled={busy || rows.some((row) => row.issues.length)} onClick={importRows} className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Importing…' : 'Import products'}</button></div><div className="max-h-80 overflow-auto"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Row</th><th className="px-4 py-3">Product</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Validation</th></tr></thead><tbody className="divide-y">{rows.map((row) => <tr key={row.rowNumber}><td className="px-4 py-3">{row.rowNumber}</td><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3">{row.price}</td><td className="px-4 py-3">{row.stock}</td><td className="px-4 py-3 text-xs">{row.issues.length ? <span className="text-red-600">{row.issues.join(', ')}</span> : <span className="text-emerald-700">Ready</span>}</td></tr>)}</tbody></table></div></article>}<QuickLinks links={page.links} navigateTo={navigateTo} /></section>;
}

function StockOverviewPage({ page, navigateTo, isActive }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const load = useCallback(async (silent = false) => { if (!silent) setLoading(true); setError(''); try { const result = await productAPI.getAllForAdmin(); setProducts(result.data || []); setLastUpdated(new Date()); } catch (requestError) { setError(requestError.response?.data?.message || 'Inventory could not be loaded.'); } finally { if (!silent) setLoading(false); } }, []);
  useEffect(() => {
    if (!isActive) return undefined;
    load();
    const timer = window.setInterval(() => load(true), 30000);
    return () => window.clearInterval(timer);
  }, [isActive, load]);
  const total = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const out = products.filter((product) => Number(product.stock || 0) <= 0).length;
  const low = products.filter((product) => Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 5).length;
  const filtered = useMemo(() => products.filter((product) => {
    const quantity = Number(product.stock || 0);
    const matchesSearch = `${product.name || ''} ${product.sku || ''}`.toLowerCase().includes(search.trim().toLowerCase());
    const matchesFilter = filter === 'all' || (filter === 'low' && quantity > 0 && quantity <= 5) || (filter === 'out' && quantity <= 0);
    return matchesSearch && matchesFilter;
  }), [products, search, filter]);
  const cards = [
    { label: 'Catalog products', value: products.length, tone: 'text-slate-900', icon: Package },
    { label: 'Units available', value: total.toLocaleString(), tone: 'text-blue-700', icon: Boxes },
    { label: 'Low stock · 1–5 units', value: low, tone: 'text-amber-700', icon: Activity },
    { label: 'Out of stock', value: out, tone: 'text-red-700', icon: ClipboardList },
  ];
  const filters = [['all', `All products (${products.length})`], ['low', `Low stock (${low})`], ['out', `Out of stock (${out})`]];
  return <section className="space-y-6"><ModuleHeader page={page} />
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-500">Stock refreshes automatically every 30 seconds{lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString()}` : ''}.</p><button type="button" onClick={() => load()} disabled={loading} className={buttonClass}><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />{loading ? 'Refreshing…' : 'Refresh now'}</button></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, tone, icon: Icon }) => <article key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5"><span className={`rounded-xl bg-slate-50 p-3 ${tone}`}><Icon size={20} /></span><div><p className="text-sm text-slate-500">{label}</p><p className={`mt-1 text-2xl font-bold ${tone}`}>{loading ? '…' : value}</p></div></article>)}</div>
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="space-y-4 border-b p-4"><div className="flex flex-wrap items-center gap-2">{filters.map(([id, label]) => <button key={id} type="button" onClick={() => setFilter(id)} className={`rounded-full px-3.5 py-2 text-sm font-semibold ${filter === id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label}</button>)}</div><div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search product name or SKU" aria-label="Search product name or SKU" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm" /></div></div>
      {loading && !products.length ? <p className="p-8 text-center text-sm text-slate-500">Loading live stock…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Available stock</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Action</th></tr></thead><tbody className="divide-y">{filtered.map((product) => { const quantity = Number(product.stock || 0); const status = quantity <= 0 ? 'Out of stock' : quantity <= 5 ? 'Low stock' : 'In stock'; return <tr key={product._id}><td className="px-5 py-3 font-semibold text-slate-800">{product.name}</td><td className="px-5 py-3 text-slate-500">{product.sku || '—'}</td><td className="px-5 py-3 font-bold tabular-nums">{quantity.toLocaleString()}</td><td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${quantity <= 0 ? 'bg-red-50 text-red-700' : quantity <= 5 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{status}</span></td><td className="px-5 py-3"><button type="button" onClick={() => navigateTo(`admin-product-edit-${product._id}`)} className="font-semibold text-orange-700">Update stock</button></td></tr>; })}{!filtered.length && <tr><td colSpan="5" className="px-5 py-10 text-center text-slate-500">{products.length ? 'No products match the selected search or filter.' : 'No products are available in the catalog.'}</td></tr>}</tbody></table></div>}
    </article><QuickLinks links={page.links} navigateTo={navigateTo} /></section>;
}

function ProductReviewsPage({ page, navigateTo }) {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const result = await productAPI.getAllForAdmin(); setProducts(result.data || []); } catch (requestError) { setError(requestError.response?.data?.message || 'Reviews could not be loaded.'); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const reviews = products.flatMap((product) => (Array.isArray(product.reviews) ? product.reviews : []).map((review, index) => ({ ...review, _key: String(review._id || review.id || `${product._id}-${index}`), productId: product._id, productName: product.name })));
  const reply = async (review) => { const text = (drafts[review._key] || '').trim(); if (!text || !review._id) return; setSaving(review._key); setError(''); setNotice(''); try { await productAPI.replyToReview(review.productId, review._id, text); setNotice('Reply saved.'); setDrafts((current) => ({ ...current, [review._key]: '' })); await load(); } catch (requestError) { setError(requestError.response?.data?.message || 'Reply could not be saved.'); } finally { setSaving(''); } };
  return <section className="space-y-6"><ModuleHeader page={page} />{error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</p>}<div className="grid gap-3 sm:grid-cols-2"><article className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Products reviewed</p><p className="mt-2 text-2xl font-bold">{loading ? '…' : new Set(reviews.map((review) => review.productId)).size}</p></article><article className="rounded-2xl border bg-white p-5"><p className="text-sm text-slate-500">Reviews loaded</p><p className="mt-2 text-2xl font-bold">{loading ? '…' : reviews.length}</p></article></div><div className="space-y-3">{loading ? <p className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500">Loading reviews…</p> : reviews.length ? reviews.map((review) => <article key={review._key} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold text-slate-800">{review.productName}</p><p className="mt-1 text-xs text-slate-500">{review.name || review.user?.name || 'Customer'} · {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'Date unavailable'}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{review.rating ? `${review.rating} / 5` : 'Review'}</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{review.comment || review.text || 'No written comment.'}</p>{review.reply ? <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><b>Admin reply{review.reply.name ? ` · ${review.reply.name}` : ''}:</b> {typeof review.reply === 'string' ? review.reply : review.reply.comment}</div> : <div className="mt-4 flex flex-col gap-2 sm:flex-row"><textarea value={drafts[review._key] || ''} onChange={(event) => setDrafts((current) => ({ ...current, [review._key]: event.target.value }))} rows="2" placeholder="Write a reply" className="min-w-0 flex-1 rounded-xl border p-3 text-sm" /><button type="button" disabled={!review._id || !drafts[review._key]?.trim() || saving === review._key} onClick={() => reply(review)} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving === review._key ? 'Saving…' : 'Reply'}</button></div>}</article>) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-semibold text-slate-700">No product reviews found</p><p className="mt-1 text-sm text-slate-500">New customer reviews will appear here.</p></div>}</div><QuickLinks links={page.links} navigateTo={navigateTo} /></section>;
}

function ReturnsPage({ page, navigateTo }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { orderAPI.getAllForAdmin().then((result) => setOrders(result.data || [])).catch((requestError) => setError(requestError.response?.data?.message || 'Orders could not be loaded.')).finally(() => setLoading(false)); }, []);
  const returns = orders.filter((order) => /return|refund/i.test(String(order.orderStatus || '')));
  return <section className="space-y-6"><ModuleHeader page={page} />{error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}<article className="overflow-hidden rounded-2xl border bg-white"><div className="border-b p-5"><h2 className="font-bold">Return and refund orders</h2><p className="mt-1 text-sm text-slate-500">{loading ? 'Loading…' : `${returns.length} matching order${returns.length === 1 ? '' : 's'}`}</p></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading orders…</p> : returns.length ? <div className="divide-y">{returns.map((order) => <button type="button" key={order._id} onClick={() => navigateTo('admin-orders')} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50"><span><b className="text-slate-800">Order #{String(order._id).slice(-7).toUpperCase()}</b><span className="ml-3 text-sm text-slate-500">{order.user?.name || 'Customer'}</span></span><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{order.orderStatus}</span></button>)}</div> : <div className="p-10 text-center"><p className="font-semibold text-slate-700">No returns or refunds in current orders</p><p className="mt-1 text-sm text-slate-500">Orders marked for return or refund will be listed here.</p></div>}</article><QuickLinks links={page.links} navigateTo={navigateTo} /></section>;
}

export default function AdminSystemPages({ tab, navigateTo, isActive = true }) {
  const moduleId = normalizeTab(tab);
  const page = modulePages[moduleId] || { title: moduleId.replace(/([A-Z])/g, ' $1').trim() || 'Admin workspace', group: 'Admin workspace', description: 'Manage this part of the store from its dedicated operations workspace.', icon: ClipboardList, links: [['admin-dashboard', 'Dashboard'], ['AdminProducts', 'Products'], ['admin-orders', 'Orders']] };
  if (moduleId === 'Marketing') return <AdminMarketingDashboard navigateTo={navigateTo} />;
  if (['Coupons', 'FlashSales', 'EmailSMS', 'AffiliateProgram'].includes(moduleId)) return <MarketingListPage page={moduleId} navigateTo={navigateTo} />;
  if (moduleId === 'Shipping') return <AdminShippingDashboard navigateTo={navigateTo} />;
  if (['ShippingZones', 'CourierAPI', 'CourierIntegration', 'DeliveryAgents'].includes(moduleId)) return <ShippingWorkspace page={moduleId} navigateTo={navigateTo} />;
  if (moduleId === 'CMS') return <AdminCMSDashboard navigateTo={navigateTo} />;
  if (['StaticPages', 'Blogs', 'MediaLibrary', 'ThemeCustomizer'].includes(moduleId)) return <CMSWorkspace page={moduleId} navigateTo={navigateTo} />;
  if (moduleId === 'VendorManagement') return <VendorManagementDashboard navigateTo={navigateTo} />;
  if (['VendorList', 'VendorRequests', 'VendorCommissions', 'VendorStores'].includes(moduleId)) return <VendorWorkspace page={moduleId} navigateTo={navigateTo} />;
  if (moduleId === 'Financial') return <FinancialDashboard navigateTo={navigateTo} />;
  if (moduleId === 'SupportReviews') return <AdminSupportDashboard navigateTo={navigateTo} />;
  if (moduleId === 'Transactions') return <TransactionsPage isActive={isActive} />;
  if (moduleId === 'PaymentGateways') return <PaymentGatewaysPage />;
  if (moduleId === 'TaxSettings') return <TaxSettingsPage />;
  if (moduleId === 'ExpenseManager') return <ExpenseManagerPage />;
  if (moduleId === 'Payouts') return <PayoutsPage />;
  if (moduleId === 'Inventory') return <AdminInventoryDashboard navigateTo={navigateTo} />;
  if (['Warehouses', 'PurchaseOrders', 'Suppliers', 'StockTransfer'].includes(moduleId)) return <InventoryWorkspace page={moduleId} navigateTo={navigateTo} />;
  if (page.feature === 'bulk') return <BulkImportPage page={page} navigateTo={navigateTo} />;
  if (page.feature === 'stock') return <StockOverviewPage page={page} navigateTo={navigateTo} isActive={isActive} />;
  if (page.feature === 'reviews') return <ProductReviewsPage page={page} navigateTo={navigateTo} />;
  if (page.feature === 'returns') return <ReturnsPage page={page} navigateTo={navigateTo} />;
  const Icon = page.icon;
  return <section className="space-y-6"><ModuleHeader page={page} /><div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]"><article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-orange-50 p-3 text-orange-700"><Icon size={22} /></span><div><h2 className="font-bold text-slate-800">Workspace</h2><p className="text-sm text-slate-500">Choose an available action to continue.</p></div></div><div className="mt-5"><QuickLinks links={page.links} navigateTo={navigateTo} /></div></article><aside className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 className="font-bold text-slate-800">Related workspaces</h2><p className="mt-2 text-sm leading-6 text-slate-500">Open the connected store tools below to continue this workflow.</p><div className="mt-4 space-y-3">{page.links.slice(0, 3).map(([id, label]) => <div key={`${id}-${label}`} className="flex items-center gap-2 text-sm text-slate-700"><span className="h-2 w-2 rounded-full bg-slate-300" />{label}</div>)}</div></aside></div><div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5"><h2 className="font-bold text-slate-800">No live records available</h2><p className="mt-1 text-sm leading-6 text-slate-600">This workspace does not have its own data service connected yet. Use the related workspaces above for live catalog, customer, order, and finance data.</p></div></section>;
}
