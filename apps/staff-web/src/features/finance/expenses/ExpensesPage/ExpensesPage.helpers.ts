import type { ExpenseView } from '@/features/finance/expenses/api';
import type { ExpenseAction } from '@/features/finance/expenses/ExpenseActions';
import { expenseColumns } from '@/features/finance/expenses/expense-columns';
import type { ExpenseTableInput } from './ExpensesPage.types';

/** The CSV covers the shown view: the whole year, or the month. */
export function csvParams(year: boolean, month: string): Record<string, string> {
  return year ? { year: month.slice(0, 4) } : { month };
}

/** The category filter offers each name the month's rows use, once. */
export function categoryOptions(
  rows: readonly Pick<ExpenseView, 'category'>[],
  name: (key: string) => string,
) {
  return [...new Set(rows.map((e) => name(e.category)))].map((l) => ({ value: l, label: l }));
}

/** The month's columns: the category filter from its rows, each row action to its handler. */
export function expenseTableColumns({ rows, label, act }: ExpenseTableInput) {
  return expenseColumns({
    label,
    categories: categoryOptions(rows, label),
    onAction: (e: ExpenseView, action: ExpenseAction) => act[action](e),
  });
}
