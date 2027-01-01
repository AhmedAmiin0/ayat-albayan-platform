import type { ExpenseView } from '@ab/money';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { ExpensesPage } from '@/features/finance/expenses/ExpensesPage/ExpensesPage';
import { mockCall } from '@ab/testing/mock-call';
import { signedIn } from '@/test/signed-in';
import { CATEGORIES } from './expenses-page-data.fixture';

export const mockApi = mockCall();

export function renderPage(
  rows: ExpenseView[],
  client = signedIn('exports.read', 'expenses.write'),
) {
  mockApi.onRead(async ({ path }) => (path === '/expense-categories' ? CATEGORIES : rows));
  render(
    <QueryClientProvider client={client}>
      <ExpensesPage month="2026-09" onMonth={vi.fn()} />
    </QueryClientProvider>,
  );
}
