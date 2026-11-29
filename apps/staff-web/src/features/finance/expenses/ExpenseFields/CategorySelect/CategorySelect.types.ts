import type { ExpenseCategoryView } from '@/features/finance/expenses/api';

export interface CategorySelectProps {
  value: string;
  categories: readonly ExpenseCategoryView[];
  onChange: (category: string) => void;
}
