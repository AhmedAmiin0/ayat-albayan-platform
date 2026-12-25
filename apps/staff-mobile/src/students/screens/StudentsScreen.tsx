import type { StudentListItemView } from '@ab/shared';
import {
  EmptyState,
  ErrorState,
  LazyList,
  Screen,
  ScreenHeader,
  t,
  WarnLine,
} from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { CourseMoveSheet } from '@/students/course-actions/CourseMoveSheet';
import { GirlsLine } from '@/students/list/GirlsLine';
import { StudentFilterBar } from '@/students/list/StudentFilterBar';
import { StudentRow } from '@/students/list/StudentRow';
import { useStudentsPage } from '@/students/list/students-page';
import { WomanNeededRow } from '@/students/list/WomanNeededRow';

interface RowInfo {
  item: StudentListItemView;
}

const keyOf = (s: StudentListItemView) => s.id;
const renderRow = ({ item }: RowInfo) => <StudentRow student={item} />;

/** Searched server-side by name, any phone format or code (R-MOB-02). */
export function StudentsScreen() {
  const { list, choice, ...s } = useStudentsPage();
  const renderGirl = ({ item }: RowInfo) => (
    <WomanNeededRow student={item} onChoose={choice.choose} />
  );
  return (
    <Screen list>
      <ScreenHeader
        title={t.nav.students}
        size="h2"
        connecting
        count={list.data ? list.total : undefined}
      />
      <SearchField compact onSearch={s.setSearch} label={t.students.searchPlaceholder} />
      <StudentFilterBar
        value={s.filters}
        onChange={s.setFilters}
        searching={s.isSearching}
        girls={s.girls}
      />
      <GirlsLine answer={s.girls} isFilterOn={s.isWomanOn} onShow={s.showGirls} />
      {s.isGone ? <WarnLine message={t.genderRule.filterGone} /> : null}
      <LazyList
        paged={list}
        keyExtractor={keyOf}
        renderItem={s.isWomanOn ? renderGirl : renderRow}
        ListEmptyComponent={
          list.data ? (
            <EmptyState title={s.empty} />
          ) : list.isError ? (
            <ErrorState onRetry={list.refresh} />
          ) : null
        }
      />
      {choice.girlId ? (
        <CourseMoveSheet
          sub={{ studentId: choice.girlId }}
          kind="teacher"
          onClose={choice.close}
          onDone={choice.close}
        />
      ) : null}
    </Screen>
  );
}
