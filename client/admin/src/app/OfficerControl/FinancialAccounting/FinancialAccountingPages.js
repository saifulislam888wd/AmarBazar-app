'use client';

import DashboardPage from './DashboardPage';
import TransactionsPage from './TransactionsPage';
import ExpenseManagerPage from './ExpenseManagerPage';
import TaxSettingsPage from './TaxSettingsPage';
import PaymentGatewaysPage from './PaymentGatewaysPage';
import PayoutsPage from './PayoutsPage';

export const FinancialDashboard = DashboardPage;
export const FinancialTransaction = TransactionsPage;
export const ExpensePage = ExpenseManagerPage;
export const TaxPage = TaxSettingsPage;
export const GatewayPage = PaymentGatewaysPage;
export const PayoutPage = PayoutsPage;

// Backward-compatible selector for older callers; each workspace now lives in its own file.
export function FinancialWorkspace({ page }) {
  if (page === 'PaymentGateways') return <PaymentGatewaysPage />;
  if (page === 'TaxSettings') return <TaxSettingsPage />;
  if (page === 'ExpenseManager') return <ExpenseManagerPage />;
  if (page === 'Payouts') return <PayoutsPage />;
  if (page === 'Transactions') return <TransactionsPage />;
  return null;
}
