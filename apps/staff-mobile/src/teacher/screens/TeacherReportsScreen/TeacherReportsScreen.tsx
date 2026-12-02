import {
  BackButton,
  EmptyState,
  ErrorState,
  type FilterPill,
  FilterPills,
  LazyList,
  Screen,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { Note } from '@/core/ui/feedback/Note';
import type { ReportListRow, ReportsView } from './TeacherReportsScreen.types';
import { useTeacherReportsScreen } from './use-teacher-reports-screen';

/** Opened from the students tab (TabItem.under): back returns there, as Android's (tabListBack). */
const back = () => backWithin('/teacher/students');

const views = (): FilterPill<ReportsView>[] => [
  { value: 'pending', label: t.reports.pending },
  { value: 'submitted', label: t.reports.submittedTitle },
  { value: 'students', label: t.teacherDash.myStudents },
];

const keyOf = (item: ReportListRow) => item.key;
const renderRow = ({ item }: { item: ReportListRow }) => item.row;

/** Reports (R-TCH-03, R-REP-05); edit while the window is open; offline the lists stay. */
export function TeacherReportsScreen() {
  const { view, setView, shown } = useTeacherReportsScreen();
  const waiting = shown.failed ? (
    <ErrorState onRetry={shown.refresh} />
  ) : (
    <Note>{t.common.loading}</Note>
  );
  return (
    <Screen list>
      <ScreenHeader
        title={t.teacherNav.reports}
        size="h2"
        connecting
        leading={<BackButton onPress={back} />}
      />
      <FilterPills
        items={views()}
        value={view}
        onChange={setView}
        accessibilityLabel={t.teacherNav.reports}
      />
      <LazyList
        data={shown.data}
        keyExtractor={keyOf}
        renderItem={renderRow}
        onEndReached={shown.more}
        refreshing={shown.refreshing}
        onRefresh={shown.refresh}
        ListEmptyComponent={shown.loaded ? <EmptyState title={shown.empty} /> : waiting}
      />
    </Screen>
  );
}
