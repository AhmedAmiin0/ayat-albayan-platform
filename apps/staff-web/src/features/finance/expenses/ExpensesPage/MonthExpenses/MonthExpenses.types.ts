import type { ExpenseView } from '@/features/finance/expenses/api';
import type { expenseColumns } from '@/features/finance/expenses/expense-columns';

export interface MonthExpensesProps {
  pending: boolean;
  loaded: boolean;
  rows: ExpenseView[];
  columns: ReturnType<typeof expenseColumns>;
}
