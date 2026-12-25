import { isWomanFilterGone } from '@ab/client-core';
import { useState } from 'react';
import { listParams } from '@/students/list/student-filters';
import { useRouteFilters } from '@/students/list/route-filters';
import { useStudentList } from '@/students/list/use-student-list-data';
import { emptyWords } from './students-page.helpers';
import { useKnownGirls } from './use-known-girls';
import { useWomanChoice } from './use-woman-choice';

/** The students' list: its search, its filters and the girls who need a woman (R-OPEN-02). */
export function useStudentsPage() {
  const [search, setSearch] = useState('');
  const { filters, setFilters } = useRouteFilters();
  const list = useStudentList({ search, ...listParams(filters) });
  const answer = list.data?.pages[0];
  const isWomanOn = filters.woman !== '';
  const isGone = isWomanFilterGone(answer, isWomanOn);
  return {
    list,
    filters,
    setFilters,
    isSearching: search !== '',
    setSearch,
    girls: useKnownGirls(answer),
    isWomanOn,
    isGone,
    empty: emptyWords({ filters, search, isGone }),
    showGirls: () => setFilters({ ...filters, status: '', woman: 'needed' }),
    choice: useWomanChoice(),
  };
}
