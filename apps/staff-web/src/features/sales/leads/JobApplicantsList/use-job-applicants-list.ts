import { useQuery } from '@tanstack/react-query';
import { withFilter, withoutFilters, withSort } from '@/lib/list/list-url';
import { jobApplicantsQuery } from '@/features/sales/leads/leads.api';
import type { JobApplicantsListProps } from './JobApplicantsList.types';

export function useJobApplicantsList({ search, onSearch }: JobApplicantsListProps) {
  const applicants = useQuery(jobApplicantsQuery(search));
  const data = applicants.data;
  return {
    applicants,
    data,
    // No applicant at all: the empty state; no match under a filter keeps the filter row.
    none: data?.total === 0 && Object.keys(search.filters).length === 0,
    sort: {
      key: search.sort.sort,
      dir: search.sort.dir,
      onChange: (next: Parameters<typeof withSort>[1]) => onSearch(withSort(search, next)),
    },
    filters: {
      values: search.filters,
      onChange: (key: string, value: string) => onSearch(withFilter(search, { key, value })),
      onClear: (keys: readonly string[]) => onSearch(withoutFilters(search, keys)),
    },
    onPage: (page: number) => onSearch({ ...search, page }),
  };
}
