import type { ExpenseCategoryView } from '@ab/money';
import { t, locale } from '@ab/mobile-kit';

const seeded: Record<string, string | undefined> = t.enums.expenseCategory;

const rowLabel = (row: ExpenseCategoryView | undefined): string | null | undefined =>
  locale === 'en' ? (row?.label_en ?? row?.label_ar) : row?.label_ar;

/** The table's label in the UI language, else the seeded word, else the key itself (as the web). */
export function categoryLabel(
  categories: readonly ExpenseCategoryView[] | undefined,
  key: string,
): string {
  return rowLabel(categories?.find((c) => c.key === key)) ?? seeded[key] ?? key;
}

/** A new expense offers the active categories; the seeded words until the table loads. */
export function activeCategories(
  categories: readonly ExpenseCategoryView[] | undefined,
): ExpenseCategoryView[] {
  const active = (categories ?? []).filter((c) => c.active);
  if (active.length > 0) return active;
  return Object.entries(seeded).map(([key, label]) => ({
    key,
    label_ar: label ?? key,
    label_en: null,
    active: true,
  }));
}
