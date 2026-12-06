import { PAYMENT_METHODS } from '@ab/catalog';
import { CURRENCY_ISOS } from '@ab/money';
import { t } from '@ab/web-kit';
import { currencySymbol } from '@/features/finance/subscriptions';
import { categoryLabel, type ExpenseCategoryView } from '@/features/finance/expenses/api';

/** The owner's tracker is in EGP; the site currencies are there for things paid abroad. */
const CURRENCIES = [...new Set(['EGP', ...CURRENCY_ISOS])];

export const currencyOptions = () =>
  CURRENCIES.map((c) => ({ value: c, label: `${currencySymbol(c)} (${c})` }));

/** Blank first: a manual method is optional. */
export const methodOptions = () => [
  { value: '', label: '—' },
  ...PAYMENT_METHODS.map((m) => ({ value: m, label: t.enums.paymentMethod[m] })),
];

/** The active categories, and the chosen one even when it was retired. */
export const categoryOptions = (categories: readonly ExpenseCategoryView[], chosen: string) =>
  categories
    .filter((c) => c.active || c.key === chosen)
    .map((c) => ({ value: c.key, label: categoryLabel(categories, c.key) }));
