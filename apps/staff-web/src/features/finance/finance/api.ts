import { invoiceCalls, receivablesCall } from '@ab/client-core';
import { invoiceRecentQuerySchema, invoiceRoutes } from '@ab/shared';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch, apiSend, call } from '@ab/web-kit';
import { sortFilterParams, type FilterSearch, type SortSearch } from '@/lib/list/list-search';
import { moneyKeys } from '@/features/finance/keys';

export type { ReceivablesView } from '@ab/money';
export type { InvoiceView } from '@ab/schedule';

/** GET /receivables: who owes, how much, how long, with one total in the reporting currency. */
export const receivablesQuery = queryOptions({
  queryKey: moneyKeys.receivables(),
  queryFn: receivablesCall({ apiFetch, apiSend }),
  staleTime: 60_000,
});

export const INVOICE_PAGE_SIZE = 25;

type InvoicesList = {
  page: number;
  from?: string;
  to?: string;
  sort?: SortSearch;
  filters?: FilterSearch;
};

/** GET /invoices/recent?from&to&kind&student&sort&dir&page: booking invoices (newest first unless sorted), with their payment. */
export const invoicesQuery = (q: InvoicesList) =>
  queryOptions({
    queryKey: moneyKeys.invoices(q),
    queryFn: () => {
      const query = invoiceRecentQuerySchema.parse({
        page: q.page,
        pageSize: INVOICE_PAGE_SIZE,
        from: q.from,
        to: q.to,
        ...Object.fromEntries(sortFilterParams(q.sort ?? {}, q.filters)),
      });
      return call({ route: invoiceRoutes.recent, query });
    },
    placeholderData: keepPreviousData,
  });

export const invoiceDownload = invoiceCalls({ apiFetch, apiSend }).download;

/** «2026» → the dashboard summary range of that year (Riyadh days; this year ends today). */
export function yearRange(year: string, today: string): { from: string; to: string } {
  return { from: `${year}-01-01`, to: today.startsWith(year) ? today : `${year}-12-31` };
}
