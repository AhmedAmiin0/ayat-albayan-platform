import { INVOICE_SORT_KEYS } from '@ab/money';
import { parsePage } from '@/features/finance/subscriptions';
import {
  parseFilterSearch,
  parseSortSearch,
  type FilterSearch,
  type SortDir,
  type SortSearch,
} from '@/lib/list/list-search';

// URL state of /admin/invoices: the page, the created-day range, the table's sort and filters.
// Defaults (page 1, no range, newest first) stay out of the URL.

export type InvoiceKindFilter = 'package' | 'makeup';
export interface InvoicesUrlSearch {
  page?: number;
  from?: string;
  to?: string;
  sort?: string;
  dir?: SortDir;
  f_student?: string;
  f_kind?: InvoiceKindFilter;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => (typeof v === 'string' && DAY.test(v) ? v : undefined);

export function parseInvoicesSearch(s: Record<string, unknown>): InvoicesUrlSearch {
  const f = parseFilterSearch(s, ['student', 'kind']);
  const kind = (['package', 'makeup'] as const).find((k) => k === f.kind);
  return {
    ...parsePage(s),
    from: day(s.from),
    to: day(s.to),
    ...parseSortSearch(s, INVOICE_SORT_KEYS),
    f_student: f.student,
    f_kind: kind,
  };
}

const isSet = (entry: [string, string | undefined]): entry is [string, string] =>
  Boolean(entry[1]);

/** Only the set values, so an empty one never reaches the URL or the API. */
const setOnly = (values: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(values).filter(isSet));

const sortOf = (s: InvoicesUrlSearch): SortSearch =>
  s.sort ? { sort: s.sort, ...(s.dir ? { dir: s.dir } : {}) } : {};

/** The list query of a parsed URL: range, sort and the column filters under their API keys. */
export function invoicesList(s: InvoicesUrlSearch): {
  page: number;
  from?: string;
  to?: string;
  sort: SortSearch;
  filters: FilterSearch;
} {
  return {
    page: s.page ?? 1,
    ...setOnly({ from: s.from, to: s.to }),
    sort: sortOf(s),
    filters: setOnly({ student: s.f_student, kind: s.f_kind }),
  };
}
