import { isWomanFilterGone } from '@ab/client-core';
import { listParams, NO_FILTERS } from '@/students/list/student-filters';
import { useRouteFilters } from '@/students/list/route-filters';
import { useStudentList } from '@/students/list/use-student-list-data';
import { emptyWords } from './students-page.helpers';
import { useKnownGirls } from './use-known-girls';
import { useSearch } from './use-search';
import { useWomanChoice } from './use-woman-choice';

/** The students' list: its search, its filters and the girls who need a woman (R-OPEN-02). */
export function useStudentsPage() {
  const { filters, setFilters, isLinked } = useRouteFilters();
  const { search, fieldKey, setSearch, clear } = useSearch(isLinked);
  const list = useStudentList({ search, ...listParams(filters) });
  const answer = list.data?.pages[0];
  const isWomanOn = filters.woman !== '';
  const isGone = isWomanFilterGone(answer, isWomanOn);
  return {
    list,
    filters,
    setFilters,
    isSearching: search !== '',
    fieldKey,
    setSearch: (text: string) => {
      setSearch(text);
      // From now on the address is the page's own: the same link clears the search again.
      if (isLinked) setFilters(filters);
    },
    girls: useKnownGirls(answer),
    isWomanOn,
    isGone,
    empty: emptyWords({ filters, search, isGone }),
    // Any other filter would hide some of the girls the line counted; only the sort stays.
    showGirls: () => {
      clear();
      setFilters({ ...NO_FILTERS, sort: filters.sort, woman: 'needed' });
    },
    choice: useWomanChoice(),
  };
}
