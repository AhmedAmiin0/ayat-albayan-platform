import type { ExpenseView } from '@ab/money';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { ExpensesPage } from '@/features/finance/expenses/ExpensesPage/ExpensesPage';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

export const ADS: ExpenseView = {
  id: '00000000-0000-4000-8000-000000000001',
  month: '2026-09',
  category: 'ads',
  amount: 8000,
  currency: 'EGP',
  note: 'فيسبوك',
  created_at: '2026-09-02T09:00:00Z',
  paid_on: '2026-09-02',
  vendor: null,
  method: null,
  has_receipt: false,
  recurring: false,
  is_draft: false,
};
export const TOOLS: ExpenseView = {
  ...ADS,
  id: '00000000-0000-4000-8000-000000000002',
  category: 'tools',
  amount: 120.5,
  currency: 'USD',
  note: null,
};
export const CATEGORIES = [
  { key: 'ads', label_ar: 'إعلانات', label_en: 'Ads', active: true },
  { key: 'rent', label_ar: 'إيجار', label_en: 'Rent', active: true },
];

export function renderPage(rows: ExpenseView[]) {
  mockApi.onRead(async ({ path }) => (path === '/expense-categories' ? CATEGORIES : rows));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExpensesPage month="2026-09" onMonth={vi.fn()} />
    </QueryClientProvider>,
  );
}
