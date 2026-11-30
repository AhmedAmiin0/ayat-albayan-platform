import { riyadhToday } from '@ab/time';
import { filterParams, type PaymentFilters } from '@/features/finance/payments/api';

/** «yyyy-01-01 … today»: a CSV needs a range; the filter's own, else this year so far. */
export function csvRange(f: PaymentFilters): { from: string; to: string } {
  // academy day (docs/34 b): the CSV's ?from&to are Riyadh days
  const to = f.to ?? riyadhToday();
  return { from: f.from ?? `${to.slice(0, 4)}-01-01`, to };
}

/** A filter that matches nothing keeps the table (its toolbar and chips) on screen. */
export function isBareEmpty(total: number | undefined, filters: PaymentFilters): boolean {
  return total === 0 && Object.keys(filterParams(filters)).length === 0;
}
