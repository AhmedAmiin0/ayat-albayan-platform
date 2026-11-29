import { CURRENCY_ISOS } from '@ab/money';

/** The owner's tracker is in EGP; the site currencies are there for things paid abroad. */
export const EXPENSE_CURRENCIES = [...new Set(['EGP', ...CURRENCY_ISOS])];
