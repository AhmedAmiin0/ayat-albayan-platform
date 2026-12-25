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

/** A list and the second question about it (`askedOnceMore`): the page waits and asks for both. */
export const bothAnswers = <T extends ListedCard>(
  lists: TeacherLists<T>,
  second: TeacherLists<T>,
): TeacherLists<T> => ({
  data: lists.data,
  isPending: lists.isPending || second.isPending,
  isError: lists.isError || second.isError,
  refetch: () => {
    lists.refetch();
    second.refetch();
  },
});
