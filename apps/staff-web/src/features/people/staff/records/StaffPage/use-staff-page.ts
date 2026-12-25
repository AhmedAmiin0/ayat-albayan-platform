import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { staffPage, useStaffReadable } from '@/features/people/staff/api';
import type { FilterPatch, StaffPageProps } from './StaffPage.types';
import { isFiltered, queryOf, usableSearch, withFilters } from './staff-search';

/** One page of the list and the ways to another: a filter, the next cursor, or back. */
export function useStaffPage({ search: raw, onSearch }: StaffPageProps) {
  const readable = useStaffReadable();
  const { can } = usePermissions();
  const search = usableSearch(raw, can);
  const page = useQuery({
    ...staffPage(queryOf(search)),
    enabled: readable,
    placeholderData: keepPreviousData,
  });
  return {
    readable,
    search,
    page,
    counts: page.data?.counts,
    filtered: isFiltered(search),
    filter: (patch: FilterPatch) => onSearch(withFilters(search, patch)),
    walk: (after: string[]) => onSearch({ ...search, after: after.length > 0 ? after : undefined }),
  };
}
