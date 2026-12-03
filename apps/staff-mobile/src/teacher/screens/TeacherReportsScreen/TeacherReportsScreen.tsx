import { boardStudents, type TeacherReportView } from '@ab/shared';
import { useViewerTz } from '@/core/lib/clock';
import { useState, type ReactElement } from 'react';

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
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { usePendingReports, useTeacherMe } from '@/teacher/lib/queries';
import { PendingReportRow, StudentHistoryRow, SubmittedReportRow } from '@/core/ui/lists/ReportRows';

/** Opened from the students tab (TabItem.under): back returns there, as Android's (tabListBack). */
const back = () => backWithin('/teacher/students');

type View = 'pending' | 'submitted' | 'students';

const views = (): FilterPill<View>[] => [
  { value: 'pending', label: t.reports.pending },
  { value: 'submitted', label: t.reports.submittedTitle },
  { value: 'students', label: t.teacherDash.myStudents },
];

interface Row {
  key: string;
  row: ReactElement;
}

// The rows are memo: a re-render hands them the same report and tz, so none redraws.
const keyOf = (item: Row) => item.key;
const renderRow = ({ item }: { item: Row }) => item.row;

interface Rows {
  data: readonly Row[];
  loaded: boolean;
  failed: boolean;
  empty: string;
  refreshing: boolean;
  refresh: () => void;
  more?: () => void;
}

/** Reports (R-TCH-03, R-REP-05); edit while the window is open; offline the lists stay. */
export function TeacherReportsScreen() {
  const [view, setView] = useState<View>('pending');
  const me = useTeacherMe();
  const tz = useViewerTz();
  const pending = usePendingReports();
  const sent = usePagedList<TeacherReportView>({ path: '/teachers/me/reports' });
  const rows: Record<View, Rows> = {
    pending: {
      data: (pending.data ?? []).map((r) => ({ key: `${r.lesson_id}:${r.student.id}`, row: <PendingReportRow row={r} tz={tz} /> })),
      loaded: pending.data !== undefined,
      failed: pending.isError,
      empty: t.reports.noPending,
      refreshing: pending.isRefetching,
      refresh: () => void pending.refetch(),
    },
    submitted: {
      data: sent.items.map((r) => ({ key: r.id, row: <SubmittedReportRow row={r} tz={tz} /> })),
      loaded: sent.data !== undefined,
      failed: sent.isError,
      empty: t.reports.noSubmitted,
      refreshing: sent.isRefetching && !sent.isFetchingNextPage,
      refresh: sent.refresh,
      more: sent.loadMore,
    },
    students: {
      // Only her current students (docs/46 D4): never paused or churned.
      data: boardStudents(me.data?.students ?? [], 'all').map((s) => ({ key: s.id, row: <StudentHistoryRow student={s} /> })),
      loaded: me.data !== undefined,
      failed: me.isError,
      empty: t.teacherDash.noStudents,
      refreshing: me.isRefetching,
      refresh: () => void me.refetch(),
    },
  };
  const shown = rows[view];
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
        ListEmptyComponent={
          shown.loaded ? (
            <EmptyState title={shown.empty} />
          ) : shown.failed ? (
            <ErrorState onRetry={shown.refresh} />
          ) : (
            <Note>{t.common.loading}</Note>
          )
        }
      />
    </Screen>
  );
}
