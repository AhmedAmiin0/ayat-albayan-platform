import { withFilter, withoutFilters, withSort, type ListUrlState } from '@/lib/list/list-url';

/** The table's sort and filter controls, each change written back to the route search. */
export function activityControls(search: ListUrlState, onSearch: (next: ListUrlState) => void) {
  return {
    sort: {
      key: search.sort.sort,
      dir: search.sort.dir,
      onChange: (next: Parameters<typeof withSort>[1]) => onSearch(withSort(search, next)),
    },
    filters: {
      values: search.filters,
      onChange: (key: string, value: string) =>
        onSearch(withFilter(search, { key, value })),
      onClear: (keys: readonly string[]) => onSearch(withoutFilters(search, keys)),
    },
  };
}
