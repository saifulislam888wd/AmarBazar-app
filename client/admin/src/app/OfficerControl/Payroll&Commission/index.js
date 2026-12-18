import AdminPayrollDashboard from './AdminPayrollDashboard';
import AdminSalaryStructure from './AdminSalaryStructure';
import AdminEmployeeSalary from './AdminEmployeeSalary';
import AdminCommissionManagement from './AdminCommissionManagement';
import AdminBonusAllowances from './AdminBonusAllowances';
import AdminSalaryDeductions from './AdminSalaryDeductions';
import AdminSalaryProcessing from './AdminSalaryProcessing';
import AdminSalaryPayments from './AdminSalaryPayments';
import AdminPayslips from './AdminPayslips';
import AdminPayrollReports from './AdminPayrollReports';

const pages = { AdminPayrollDashboard, AdminSalaryStructure, AdminEmployeeSalary, AdminCommissionManagement, AdminBonusAllowances, AdminSalaryDeductions, AdminSalaryProcessing, AdminSalaryPayments, AdminPayslips, AdminPayrollReports };

export default function PayrollPages({ pageId }) {
  const Page = pages[pageId] || AdminPayrollDashboard;
  return <Page />;
}
