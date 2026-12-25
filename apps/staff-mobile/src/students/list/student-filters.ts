import { STUDENT_FILTER_KEYS, type StudentSortKey } from '@ab/shared';
import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';

/** The server's default (newest) or one column ascending (GET /students ?sort=&dir=). */
export const SORT_CHOICES = ['newest', 'name', 'code', 'remaining'] as const;
export type SortChoice = (typeof SORT_CHOICES)[number];
const SORT_KEY: Record<Exclude<SortChoice, 'newest'>, StudentSortKey> = { name: 'name', code: 'code', remaining: 'remaining' };

export type FilterKey = (typeof STUDENT_FILTER_KEYS)[number];

/** An empty string means all; names match the API query (R-STU-01). */
export type StudentFilters = Record<FilterKey, string> & { sort: SortChoice };

export const NO_FILTERS: StudentFilters = {
  status: '',
  teacher: '',
  program: '',
  package: '',
  weekly: '',
  tz: '',
  woman: '',
  sort: 'newest',
};

/** The counts are per status, and their route does not know the girls' filter. */
const COUNTED = STUDENT_FILTER_KEYS.filter((k) => k !== 'status' && k !== 'woman');

/** Query params of GET /students/status-counts. */
export const countParams = (f: StudentFilters): Record<string, string | undefined> =>
  Object.fromEntries(COUNTED.map((k) => [k, f[k] || undefined]));

/** Query params of GET /students: every set filter, and the sort. */
export function listParams(f: StudentFilters): Record<string, string | undefined> {
  const sorted = f.sort === 'newest' ? {} : { sort: SORT_KEY[f.sort], dir: 'asc' };
  const own = { status: f.status || undefined, woman: f.woman || undefined };
  return { ...countParams(f), ...own, ...sorted };
}

/** How many filters are set (the sort is not a filter). */
export const activeCount = (f: StudentFilters): number => STUDENT_FILTER_KEYS.filter((k) => f[k] !== '').length;

/** The API's count for a status; undefined unless it really is a number (never «NaN»). */
export function countOf(counts: unknown, status: StudentStatus): number | undefined {
  const n: unknown = typeof counts === 'object' && counts !== null ? Reflect.get(counts, status) : undefined;
  return typeof n === 'number' ? n : undefined;
}

/** Undefined until every per-status count is known. */
export function totalOf(counts: unknown): number | undefined {
  const all = STUDENT_STATUSES.map((s) => countOf(counts, s));
  return all.every((n): n is number => n !== undefined)
    ? all.reduce((a, b) => a + b, 0)
    : undefined;
}
