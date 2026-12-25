import { riyadhToday } from '@ab/time';
import type { PaymentFilters } from '@/features/finance/payments/api';

/** «yyyy-01-01 … today»: a CSV needs a range; the filter's own, else this year so far. */
export function csvRange(f: PaymentFilters): { from: string; to: string } {
  // academy day (docs/34 b): the CSV's ?from&to are Riyadh days
  const today = riyadhToday();
  const to = f.to ?? today;
  return { from: f.from ?? `${to.slice(0, 4)}-01-01`, to };
}
