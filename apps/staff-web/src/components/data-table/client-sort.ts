import { matchesQuery } from '@ab/core';
import { z } from 'zod';

// Pure compare/match for client-side tables (DataTable `clientSort` / `clientFilter`).

/** Arabic order for names (ignores case; «10» after «9»). */
const collator = new Intl.Collator('ar', { numeric: true, sensitivity: 'base' });

const emptyCell = z.union([z.null(), z.undefined(), z.literal('')]);
const isEmpty = (v: unknown): boolean => emptyCell.safeParse(v).success;

const sameTypePair = z.union([
  z.tuple([z.number(), z.number()]).transform(([a, b]) => a - b),
  z
    .tuple([z.instanceof(Date), z.instanceof(Date)])
    .transform(([a, b]) => a.getTime() - b.getTime()),
  z.tuple([z.boolean(), z.boolean()]).transform(([a, b]) => Number(a) - Number(b)),
]);

/** Ascending compare: numbers numerically, dates by time, the rest as Arabic text; empties last. */
export function compareValues(a: unknown, b: unknown): number {
  if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(a)) - Number(isEmpty(b));
  const typed = sameTypePair.safeParse([a, b]);
  return typed.success ? typed.data : collator.compare(String(a), String(b));
}

export type FilterKind = 'text' | 'select';

/** Does a cell pass a filter? text: contains, ignoring case/tashkeel/hamza forms; select: exact. */
export function matchesFilter(value: unknown, query: string, kind: FilterKind = 'text'): boolean {
  if (query === '') return true;
  const text = isEmpty(value) ? '' : String(value);
  if (kind === 'select') return text === query;
  return matchesQuery(text, query);
}

/** The header click cycle: none → asc → desc → none. */
export function nextSortDir(dir: 'asc' | 'desc' | false): 'asc' | 'desc' | false {
  if (dir === false) return 'asc';
  return dir === 'asc' ? 'desc' : false;
}
