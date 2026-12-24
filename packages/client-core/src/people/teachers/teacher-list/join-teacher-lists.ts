import type { UseQueryResult } from '@tanstack/react-query';
import type { ListedCard, TeacherLists } from './teacher-list.types';
import { teachersForAll } from './teachers-for-all';

/** One answer out of one per child, for `useQueries`: no data before every list is there. */
export function joinTeacherLists<T extends ListedCard>(
  results: readonly UseQueryResult<T[]>[],
): TeacherLists<T> {
  const lists = results.flatMap(({ data }) => (data ? [data] : []));
  return {
    data: lists.length === results.length ? teachersForAll(lists) : undefined,
    isPending: results.some((result) => result.isPending),
    isError: results.some((result) => result.isError),
    refetch: () => {
      for (const result of results) void result.refetch();
    },
  };
}
