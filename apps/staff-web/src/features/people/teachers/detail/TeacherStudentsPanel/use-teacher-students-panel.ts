import type { StudentStatus } from '@ab/catalog';
import { CURRENT_STUDENT_STATUSES } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  setColumnFilter,
  studentListQuery,
  studentStatusCountsQuery,
} from '@/features/people/students';
import type { FilterSearch, SortSearch } from '@/lib/list/list-search';
import { panelView } from '@/features/people/teachers/detail/teacher-students-view';

export function useTeacherStudentsPanel(teacherId: string) {
  const [statuses, setStatuses] = useState<readonly StudentStatus[]>(CURRENT_STUDENT_STATUSES);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortSearch>({});
  const [columns, setColumns] = useState<FilterSearch>({});
  const list = useQuery(
    studentListQuery('', page, panelView({ teacherId, statuses, sort, columns })),
  );
  const counts = useQuery(studentStatusCountsQuery({ teacher: teacherId }));
  const pick = (next: readonly StudentStatus[]) => {
    setStatuses(next);
    setPage(1);
  };
  const onSort = (next: { key?: string; dir?: SortSearch['dir'] }) => {
    setSort(next.key ? { sort: next.key, dir: next.dir } : {});
    setPage(1);
  };
  const onFilter = (key: string, value: string) => {
    setColumns(setColumnFilter(columns, { key, value }));
    setPage(1);
  };
  const onClearFilters = (keys: string[]) => {
    setColumns((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !keys.includes(k))));
    setPage(1);
  };
  const toggle = (s: StudentStatus) =>
    pick(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s]);
  const all = statuses.length === 0;
  const showAll = () => pick(all ? CURRENT_STUDENT_STATUSES : []);
  const total = list.isPlaceholderData ? undefined : list.data?.total;
  const items = list.data?.items ?? [];
  const table = {
    sort: { key: sort.sort, dir: sort.dir, onChange: onSort },
    filters: { values: columns, onChange: onFilter, onClear: onClearFilters },
    toolbar: { total },
    data: items,
  };
  return { statuses, page, setPage, list, counts, toggle, all, showAll, table };
}
