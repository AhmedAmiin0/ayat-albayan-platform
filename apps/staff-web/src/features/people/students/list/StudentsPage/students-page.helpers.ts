import { t } from '@ab/web-kit';
import type { ListPage } from './StudentsPage.types';

export const withoutKeys = (columns: Record<string, string> = {}, keys: string[]) =>
  Object.fromEntries(Object.entries(columns).filter(([k]) => !keys.includes(k)));

/** The counts know only the R-STU-01 filters: under a search or column filter they mismatch. */
export const isNarrowed = (search: string, columns: Record<string, string> = {}) =>
  Boolean(search) || Object.values(columns).some(Boolean);

/** One count form for every n; Arabic plural forms come when copy needs them. */
const countTextOf = (total: number | undefined) =>
  total === undefined ? null : t.students.count.replace('{n}', String(total));

export function listPageOf<T>(data: ListPage<T> | undefined, unfiltered: boolean) {
  const total = data?.total;
  return {
    items: data?.items ?? [],
    total,
    countText: countTextOf(total),
    none: total === 0 && unfiltered,
  };
}
