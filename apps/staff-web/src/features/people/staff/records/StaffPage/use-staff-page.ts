import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { usePermissions } from '@ab/web-kit';
import { staffPage, useStaffLive, useStaffReadable } from '@/features/people/staff/api';
import type { FilterPatch, StaffPageProps } from './StaffPage.types';
import { isFiltered, queryOf, usableSearch, withFilters } from './staff-search';

/** One page of the list and the ways to another: a filter, the next cursor, or back. */
export function useStaffPage({ search: raw, onSearch }: StaffPageProps) {
  const readable = useStaffReadable();
  useStaffLive();
  const { can } = usePermissions();
  const search = usableSearch(raw, can);
  const title = useRef<HTMLDivElement>(null);
  const page = useQuery({
    ...staffPage(queryOf(search)),
    enabled: readable,
    placeholderData: keepPreviousData,
  });
  return {
    title,
    readable,
    search,
    page,
    counts: page.data?.counts,
    /** A later page can empty while it is open, so only a bare first page means nobody at all. */
    isPart: isFiltered(search) || search.after !== undefined,
    filter: (patch: FilterPatch) => onSearch(withFilters(search, patch)),
    walk: (after: string[]) => onSearch({ ...search, after: after.length > 0 ? after : undefined }),
  };
}
