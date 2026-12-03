import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { studentListQuery, studentStatusCountsQuery } from '@/features/people/students/api';
import { useStudentPick } from '@/features/people/assistants';
import { setFilter } from '@/features/people/students/list/filters';
import type { StudentKindSwitchProps } from '@/features/people/students/list/StudentKindSwitch';
import { studentListState } from '@/features/people/students/list/list-state';
import { isUnfiltered, studentTableControls } from '@/features/people/students/list/search';
import { studentColumns } from '@/features/people/students/list/studentColumns';
import { useStudentFilters } from '@/features/people/students/list/use-student-filters';
import type { StudentsPageProps } from './StudentsPage.types';
import { isNarrowed, listPageOf, withoutKeys } from './students-page.helpers';

/** Any search, filter or sort change goes back to page 1 (R-STU-01..03, R-NFR-08). */
export function useStudentsPage(props: StudentsPageProps) {
  const { search, page, filters = {}, sort, columns: colFilters, onChange, onOpen } = props;
  const list = useQuery(studentListQuery(search, page, { filters, sort, columns: colFilters }));
  const { data } = list;
  const counts = useQuery(studentStatusCountsQuery({ ...filters, status: undefined }));
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const pick = useStudentPick();
  const view = { search, page: 1, filters, sort, columns: colFilters };
  const extra = useStudentFilters({
    value: filters,
    onChange: (next) => onChange({ ...view, filters: next }),
    onClearAll: (keys) =>
      onChange({ ...view, filters: {}, columns: withoutKeys(colFilters, keys) }),
  });
  const onKind: StudentKindSwitchProps['onChange'] = (st) =>
    onChange({ ...view, filters: setFilter(filters, 'status', st) });
  return {
    ...listPageOf(data, isUnfiltered(view)),
    data,
    page,
    search,
    state: studentListState(list),
    retry: () => void list.refetch(),
    pick,
    columns: studentColumns(onOpen, pick.column),
    controls: studentTableControls(view, onChange),
    extra,
    kind: {
      status: filters.status,
      counts: isNarrowed(search, colFilters) ? undefined : counts.data,
      onChange: onKind,
    },
    onSearch: (term: string) => onChange({ ...view, search: term }),
    onPage: (p: number) => onChange({ ...view, page: p }),
    adding,
    startAdd: () => setAdding(true),
    stopAdd: () => setAdding(false),
    added: (message: string) => {
      setAdding(false);
      setNotice(message);
    },
    notice,
    setNotice,
    dismiss: () => setNotice(null),
  };
}
