import { useEffect, useState } from 'react';
import MasterLayout from '../Layout/MasterLayout';
import AddCategory from '../app/E-commerceSystems/ProductManagement/AddCategory';
import AddBrand from '../app/E-commerceSystems/ProductManagement/AddBrand';
import Profile from '../app/auth/Profile/Profile';
import AdminOrders from '../app/E-commerceSystems/OrderManagement/AdminOrders';
import AllProducts from '../app/E-commerceSystems/ProductManagement/AllProducts';
import AddProductDetails from '../components/(storefront)/AddProductForm/sections/addProductDetails';
import AdminCustomers from '../app/User&CRM/AdminCustomers';
import CustomerAudioAnnouncementSettings from '../app/User&CRM/CustomerAudioAnnouncementSettings';
import AdminChatPanel from '../app/Support&Reputation/AdminChatPanel';
import AdminHeroSlides from '../app/Marketing/AdminHeroSlides';
import AdminChallans from '../app/E-commerceSystems/OrderManagement/AdminChallans';
import AdminCreateChallan from '../app/E-commerceSystems/OrderManagement/AdminCreateChallan';
import AdminOverview from '../app/Dashboard&Analytics/AdminOverview';
import AdminGifts from '../app/Marketing/AdminGifts';
import AdminEmployees from '../app/OfficerControl/StaffAccounts/AdminEmployees';
import AdminAddEmployee from '../app/OfficerControl/StaffAccounts/AdminAddEmployee';
import AdminEmployeeAccountsList from '../app/OfficerControl/StaffAccounts/AdminEmployeeAccountsList';
import AdminEmployeeHistoryPage from '../app/OfficerControl/StaffAccounts/AdminEmployeeHistoryPage';
import CircularApplicationForm from '../app/OfficerControl/StaffAccounts/CircularApplicationForm';
import AdminCircularApplicants from '../app/OfficerControl/StaffAccounts/AdminCircularApplicants';
import EmployeePositions from '../app/OfficerControl/Employee&Officer/EmployeePositions';
import AdminStaffOverview from '../app/OfficerControl/StaffAccounts/AdminStaffOverview';
import AdminStaffWorkspacePage, { isStaffNavigationItem } from '../app/OfficerControl/StaffAccounts/AdminStaffWorkspacePage';
import AdminAccountSettings from '../app/settings/AdminAccountSettings';
import AdminSystemPages from '../components/Admin/AdminSystemPages';
import AdminOfficeLevels from '../app/OfficerControl/StaffAccounts/AdminOfficeLevels';
import AdminProductManagementDashboard from '../app/E-commerceSystems/ProductManagement/Dashboard';
import AdminOrderManagementDashboard from '../app/E-commerceSystems/OrderManagement/Dashboard';
import AdminTrafficPage from '../app/Dashboard&Analytics/AdminTrafficPage';
import AdminSalesReport from '../app/Dashboard&Analytics/AdminSalesReport';
import FinancialDashboard from '../app/OfficerControl/FinancialAccounting/DashboardPage';
import PayrollPages from '../app/OfficerControl/Payroll&Commission';

const AdminDashboard = ({ activeTab, navigateTo, handleBack }) => {
  const [visitedTabs, setVisitedTabs] = useState(() => [activeTab]);

  useEffect(() => {
    setVisitedTabs((current) => current.includes(activeTab) ? current : [...current, activeTab]);
  }, [activeTab]);

  const renderPage = (tab) => tab === 'profile' ? <Profile />
    : tab === 'admin-account-settings' ? <AdminAccountSettings />
    : tab === 'Financial' ? <FinancialDashboard navigateTo={navigateTo} />
    : tab === 'Product' ? <AdminProductManagementDashboard navigateTo={navigateTo} />
    : tab === 'Order' ? <AdminOrderManagementDashboard navigateTo={navigateTo} />
    : ['AdminStaffOverview', 'AdminStaffDashboard'].includes(tab) ? <AdminStaffOverview navigateTo={navigateTo} />
    : tab === 'AdminAddEmployee' ? <AdminAddEmployee />
    : tab === 'AdminCircularApplication' ? <CircularApplicationForm />
    : tab === 'AdminAllApplicants' ? <AdminCircularApplicants />
    : tab.startsWith('AdminEmployeeHistory-') ? <AdminEmployeeHistoryPage employeeId={tab.slice('AdminEmployeeHistory-'.length)} navigateTo={navigateTo} />
    : tab === 'AdminEmployeeManagement' ? <AdminEmployeeAccountsList navigateTo={navigateTo} />
    : ['AdminEmployeeApplications', 'Adminapprovalrequest'].includes(tab) ? <AdminEmployees key={tab} initialTab="applications" />
    : ['AdminAccountSession', 'AdminAccountEmployees', 'AdminStaffAllAccounts', 'AdminStaffAddAccount', 'AdminAllEmployees', 'AdminEmployeeDirectory', 'AdminOfficerManagement', 'AdminSeniorOfficers'].includes(tab) ? <AdminEmployees key={tab} initialTab="employees" />
    : ['AdminEmployeePositions', 'Rank', 'AdminRanks'].includes(tab) ? <EmployeePositions />
    : ['OfficeLayer', 'AdminOfficeLevels'].includes(tab) ? <div className="rounded-2xl border border-slate-200 bg-white p-6"><AdminOfficeLevels navigateTo={navigateTo} /></div>
    : tab === 'AdminStaffAssignments' ? <AdminEmployees key={tab} initialTab="assignments" />
    : Object.prototype.hasOwnProperty.call({ AdminPayrollDashboard: true, AdminSalaryStructure: true, AdminEmployeeSalary: true, AdminCommissionManagement: true, AdminBonusAllowances: true, AdminSalaryDeductions: true, AdminSalaryProcessing: true, AdminSalaryPayments: true, AdminPayslips: true, AdminPayrollReports: true }, tab.split('-').at(-1)) ? <PayrollPages pageId={tab.split('-').at(-1)} />
    : tab === 'AdminProductAssignments' ? <AdminEmployees key={tab} initialTab="products" />
    : ['AdminEmployees', 'AdminStaffVerification'].includes(tab) ? <AdminEmployees key={tab} initialTab="employees" />
    : tab === 'AdminOrderAssignments' ? <AdminEmployees key={tab} initialTab="orders" />
    : isStaffNavigationItem(tab.split('-').at(-1)) ? <AdminStaffWorkspacePage key={tab} pageId={tab.split('-').at(-1)} navigateTo={navigateTo} />
    : tab.startsWith('admin-chat') ? <AdminChatPanel isActive={tab === activeTab} initialConversationId={tab.startsWith('admin-chat-') ? tab.replace('admin-chat-', '') : ''} />
    : tab === 'admin-orders' ? <AdminOrders isActive={tab === activeTab} />
    : tab === 'admin-challans' ? <AdminChallans navigateTo={navigateTo} />
    : tab === 'admin-create-challan' ? <AdminCreateChallan navigateTo={navigateTo} />
    : tab === 'AdminHeroSlides' ? <AdminHeroSlides />
    : tab === 'AdminGifts' ? <AdminGifts />
    : tab === 'SalesReport' ? <AdminSalesReport />
    : tab === 'AdminCustomers' ? <AdminCustomers />
    : tab === 'CustomerAudioAnnouncement' ? <CustomerAudioAnnouncementSettings />
    : tab === 'ProductDetailsList' ? <AllProducts navigateTo={navigateTo} detailsOnly />
    : tab.startsWith('product-details-') ? (() => {
      const [productRoute, query = ''] = tab.split('?');
      const productId = productRoute.slice('product-details-'.length);
      const initialReviewId = new URLSearchParams(query).get('review') || '';
      return (
        <AddProductDetails
          productId={productId}
          initialReviewId={initialReviewId}
          isAdmin
          onBack={() => navigateTo('ProductDetailsList')}
          onClose={() => navigateTo('ProductDetailsList')}
          onEdit={() => navigateTo(`admin-product-edit-${productId}?details=${encodeURIComponent(productId)}`)}
        />
      );
    })()
    : tab.startsWith('admin-product-edit-') ? (() => {
      const [editRoute, query = ''] = tab.split('?');
      const productId = editRoute.slice('admin-product-edit-'.length);
      const returnToDetailsId = new URLSearchParams(query).get('details') || '';
      return (
        <AllProducts
          navigateTo={navigateTo}
          productIdToEdit={productId}
          returnToDetailsId={returnToDetailsId}
        />
      );
    })()
    : tab === 'AdminProducts' ? <AllProducts navigateTo={navigateTo} />
    : tab === 'CategoryAdd' ? <div className="rounded-2xl border border-slate-200 bg-white p-6"><AddCategory /></div>
    : tab === 'BrandAdd' ? <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"><AddBrand /></div>
    : tab === 'Product Add' || tab === 'ProductsAdd' ? <AllProducts navigateTo={navigateTo} startCreate />
    : ['admin-dashboard', 'home', 'AdminDashboard', 'DashboardOverview', 'main-DashboardOverview'].includes(tab) ? <AdminOverview navigateTo={navigateTo} />
    : tab === 'LiveTraffic' ? <AdminTrafficPage navigateTo={navigateTo} />
    : <AdminSystemPages tab={tab} navigateTo={navigateTo} isActive={tab === activeTab} />;

  return <MasterLayout activeTab={activeTab} setActiveTab={navigateTo} handleBack={handleBack}>
  {[...new Set([...visitedTabs, activeTab])].map((tab) => (
    <div key={tab} className={tab === activeTab ? '' : 'hidden'} aria-hidden={tab !== activeTab}>
      {renderPage(tab)}
    </div>
  ))}
</MasterLayout>;
};

export default AdminDashboard;
