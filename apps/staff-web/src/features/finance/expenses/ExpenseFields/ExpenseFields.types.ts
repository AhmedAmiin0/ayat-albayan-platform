import type { ExpenseCategoryView } from '@/features/finance/expenses/api';
import type { ExpenseForm } from '@/features/finance/expenses/expense-form';

export interface ExpenseFieldsProps {
  form: ExpenseForm;
  set: (patch: Partial<ExpenseForm>) => void;
  categories: readonly ExpenseCategoryView[];
  amountError?: string | undefined;
}
