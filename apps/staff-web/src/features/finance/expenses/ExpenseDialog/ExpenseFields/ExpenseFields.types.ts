import type { FormMessages } from '@ab/client-core';
import type { ExpenseCategoryView } from '@/features/finance/expenses/api';
import type { useExpenseDialog } from '@/features/finance/expenses/ExpenseDialog/use-expense-dialog';

export interface ExpenseFieldsProps {
  form: ReturnType<typeof useExpenseDialog>['form'];
  categories: readonly ExpenseCategoryView[];
  messages: FormMessages;
}
