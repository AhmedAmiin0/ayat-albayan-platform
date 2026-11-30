import type { FilterSearch } from '@/lib/list/list-search';
import type { SubscriptionsUrlSearch } from '@/features/finance/subscriptions/search';

/** The column filter inputs as typed in the URL; an absent filter is an empty input. */
export const filterValuesOf = (search: SubscriptionsUrlSearch) => ({
  student: search.f_student ?? '',
  package: search.f_package ?? '',
});

/**
 * No packages at all: no status tab and no filter. A filter that matches nothing keeps the table
 * (its toolbar and chips) on screen.
 */
export function isBare(
  total: number | undefined,
  search: SubscriptionsUrlSearch,
  filters: FilterSearch,
) {
  const unfiltered = !search.status && Object.keys(filters).length === 0;
  return total === 0 && unfiltered;
}

/** Page 1 stays out of the URL. */
export const pageSearch = (page: number) => ({ page: page > 1 ? page : undefined });
