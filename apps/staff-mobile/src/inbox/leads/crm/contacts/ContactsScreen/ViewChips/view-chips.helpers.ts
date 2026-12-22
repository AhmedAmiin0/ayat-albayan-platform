import type { CrmContactFilters } from '@ab/shared';

/** Sorted keys; JSON leaves unset (undefined) ones out. */
const asText = (f: CrmContactFilters): string =>
  JSON.stringify(Object.fromEntries(Object.entries(f).sort(([a], [b]) => a.localeCompare(b))));

/** The same filters, whatever their order and unset keys. */
export const sameFilters = (a: CrmContactFilters, b: CrmContactFilters): boolean =>
  asText(a) === asText(b);
