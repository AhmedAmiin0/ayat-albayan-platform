import type { OpenUnpaidPackage } from '@ab/shared';
import { NEW_PACKAGE } from '@ab/client-core';
import { formatAmount } from '@ab/money';
import { calendarDayText } from '@ab/time';
import { currencyName, locale, t } from '@ab/mobile-kit';
import { fill } from '@/sales/sales';

const T = t.paymentLinks.target;

const packageLabel = (p: OpenUnpaidPackage): string => {
  const date = calendarDayText(p.starts_on, locale, { dateStyle: 'medium' });
  const amount = formatAmount(p.price);
  const terms = { lessons: String(p.lessons_total), amount, currency: currencyName(p.currency) };
  return `${T.existing} · ${fill(T.package, { ...terms, date })}`;
};

/** Each open package to pay as it is, then a new package. */
export const targetItems = (open: readonly OpenUnpaidPackage[]) => [
  ...open.map((p) => ({ value: p.id, label: packageLabel(p) })),
  { value: NEW_PACKAGE, label: T.fresh },
];
