'use client';

import FinancialTransaction from './FinancialTransaction';

export default function TransactionsPage({ isActive = true }) {
  return <FinancialTransaction isActive={isActive} />;
}
