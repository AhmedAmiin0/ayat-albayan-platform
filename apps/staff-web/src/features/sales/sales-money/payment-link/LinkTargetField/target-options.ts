import type { OpenUnpaidPackage } from '@ab/shared';
import { NEW_PACKAGE } from '@ab/client-core';
import { calendarDayText } from '@ab/time';
import { locale, t } from '@ab/web-kit';
import { fillText, moneySlots } from '@/features/sales/payment-links';

const T = t.paymentLinks.target;

const packageLabel = (p: OpenUnpaidPackage): string => {
  const date = calendarDayText(p.starts_on, locale, { dateStyle: 'medium' });
  const terms = { lessons: p.lessons_total, ...moneySlots(p.price, p.currency), date };
  return `${T.existing} · ${fillText(T.package, terms)}`;
};

/** Each open package to pay as it is, then a new package. */
export const targetOptions = (open: readonly OpenUnpaidPackage[]) => [
  ...open.map((p) => ({ value: p.id, label: packageLabel(p) })),
  { value: NEW_PACKAGE, label: T.fresh },
];
