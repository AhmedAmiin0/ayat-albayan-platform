import { payoutExportQuerySchema, paymentExportFilterSchema } from '@ab/shared';
import { badRequest } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import { parseRange } from '@/modules/reporting/dashboard';

/** payments.csv: the range answers its own codes first, then the page filters. */
export function paymentsQuery(query: unknown) {
  return { range: parseRange(query), filter: parseOrThrow(paymentExportFilterSchema, query) };
}

/** payouts.csv: anything but `?month=YYYY-MM` is 400 invalid_month. */
export function payoutMonth(query: unknown): string {
  const parsed = payoutExportQuerySchema.safeParse(query);
  if (!parsed.success) throw badRequest('invalid_month');
  return parsed.data.month;
}
