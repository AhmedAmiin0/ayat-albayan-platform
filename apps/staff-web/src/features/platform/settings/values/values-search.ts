import { z } from 'zod';

/** Desktop filters; like the search, they list every group in the all-results view. */
export type ValuesFilter = 'modified' | 'public';

/** The search params of /admin/settings/values: the group in view, the search text, a filter. */
export interface ValuesSearch {
  group?: string;
  q?: string;
  filter?: ValuesFilter;
}

const filterSchema: z.ZodType<ValuesFilter> = z.enum(['modified', 'public']);
const nonEmpty = z.string().min(1);

/** Keeps only string params (unknown groups are resolved by the page). */
export function parseValuesSearch(search: Record<string, unknown>): ValuesSearch {
  const out: ValuesSearch = {};
  const group = nonEmpty.safeParse(search.group);
  const q = nonEmpty.safeParse(search.q);
  const filter = filterSchema.safeParse(search.filter);
  if (group.success) out.group = group.data;
  if (q.success) out.q = q.data;
  if (filter.success) out.filter = filter.data;
  return out;
}

export const showsAll = (s: ValuesSearch): boolean =>
  (s.q ?? '').trim() !== '' || s.filter !== undefined;
