import type { ExpenseCategoryView } from '@/features/finance/expenses/api';

/** Active categories, plus the expense's own one when it was retired. */
export function shownCategories(categories: readonly ExpenseCategoryView[], current: string) {
  return categories.filter((c) => c.active || c.key === current);
}
