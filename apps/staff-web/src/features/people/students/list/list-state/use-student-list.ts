import { useQuery } from '@tanstack/react-query';
import { studentListQuery, studentStatusCountsQuery } from '@/features/people/students/api';
import { emptyWords } from '@/features/people/students/list/girls';
import type { StudentsSearch } from '@/features/people/students/list/search';
import { studentListState } from './list-state';

/** The page's reads: the list, and the counts of the kinds where they match the list. */
export function useStudentList(view: StudentsSearch) {
  const { search, page, filters = {}, sort, columns } = view;
  const list = useQuery(studentListQuery(search, page, { filters, sort, columns }));
  // The route of the counts does not know this filter and refuses it.
  const isCounted = filters.woman === undefined;
  const counts = useQuery({
    ...studentStatusCountsQuery({ ...filters, status: undefined }),
    enabled: isCounted,
  });
  // The counts know neither the search nor the column filters: they would not match the list.
  const isNarrowed = Boolean(search) || Object.values(columns ?? {}).some(Boolean);
  return {
    data: list.data,
    state: studentListState(list, emptyWords(view, list.data)),
    counts: isNarrowed || !isCounted ? undefined : counts.data,
    retry: () => void list.refetch(),
  };
}
