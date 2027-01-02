import { studentCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import type { StudentListItem } from '@ab/shared';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { canAdd, memberOf } from '@/booking/group/group';
import type { GroupResultsProps } from './GroupResults.types';

const students = studentCalls(call);

/**
 * GET /students, the students screen's search, under the same list key (R-STU-01). The key leaves
 * out the page size, so both read the default size: one cached list, pages that line up.
 */
export function useGroupResults({ search, chatPhone, members, onAdd, already }: GroupResultsProps) {
  const list = usePagedList<StudentListItem>({
    path: '/students',
    params: { search },
    read: (at, signal) => students.list({ search, ...at }, signal),
  });
  const rows = list.items.filter((row) => canAdd(row, { chatPhone, members }));
  const isMember = (row: StudentListItem) => members.some((m) => m.id === row.id);
  const added = already === undefined ? [] : list.items.filter(isMember);
  return {
    rows,
    added,
    loading: list.isPending,
    failed: list.isError,
    retry: list.refresh,
    empty: list.isSuccess && rows.length + added.length === 0,
    add: (row: StudentListItem) => onAdd(memberOf(row)),
  };
}
