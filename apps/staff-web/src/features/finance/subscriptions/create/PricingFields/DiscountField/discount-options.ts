import { t } from '@ab/web-kit';

const discountNames = new Map(Object.entries(t.pricing.discounts));

const discountLabel = (d: number) => discountNames.get(`${d}`) ?? `${d}%`;

/** Discount pills: a named label when ar.json has one, else the bare percent. */
export const discountOptions = (discounts: readonly number[]) =>
  discounts.map((d) => ({ value: String(d), label: discountLabel(d) }));
