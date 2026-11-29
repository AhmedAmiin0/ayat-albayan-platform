import type { ExpenseView } from '@/features/finance/expenses/api';
import type { ExpenseAction } from '@/features/finance/expenses/ExpenseActions';

export interface ExpensesPageProps {
  month: string;
  onMonth: (month: string) => void;
}

/** The dialog open: a new expense, one being edited, or none. */
export type ExpenseEditing = ExpenseView | 'new' | null;

export interface ExpenseTableInput {
  rows: readonly ExpenseView[];
  label: (key: string) => string;
  act: Record<ExpenseAction, (e: ExpenseView) => void>;
}
