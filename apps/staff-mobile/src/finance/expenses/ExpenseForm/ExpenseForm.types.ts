import type { ExpenseCategoryView } from '@ab/money';

export interface ExpenseFormProps {
  categories: readonly ExpenseCategoryView[] | undefined;
  onDone: () => void;
}
