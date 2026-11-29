import type { FilterSearch, SortDir, SortSearch } from '@/lib/list/list-search';

/** One filter change: a blank value drops the key, any other replaces it trimmed. */
export function withFilterValue(filters: FilterSearch, key: string, value: string): FilterSearch {
  const rest = Object.fromEntries(Object.entries(filters).filter(([k]) => k !== key));
  const trimmed = value.trim();
  return trimmed ? { ...rest, [key]: trimmed } : rest;
}

/** DataTable's sort change: no key clears the sort; a missing dir is left out. */
export function sortFromTable(next: { key?: string; dir?: SortDir }): SortSearch {
  if (!next.key) return {};
  return { sort: next.key, ...(next.dir ? { dir: next.dir } : {}) };
}
