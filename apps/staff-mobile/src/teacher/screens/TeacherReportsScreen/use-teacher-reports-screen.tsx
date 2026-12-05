import { boardStudents, type TeacherReportView } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { PendingReportRow, StudentHistoryRow, SubmittedReportRow } from '@/core/ui/lists/ReportRows';
import { usePendingReports } from '@/teacher/lib/queries';
import { useTeacherMe } from '@/core/lib/query/use-teacher-me';
import type {
  ReportRows,
  ReportsView,
  TeacherReportsScreenState,
} from './TeacherReportsScreen.types';

export function useTeacherReportsScreen(): TeacherReportsScreenState {
  const [view, setView] = useState<ReportsView>('pending');
  const me = useTeacherMe();
  const tz = useViewerTz();
  const pending = usePendingReports();
  const sent = usePagedList<TeacherReportView>({ path: '/teachers/me/reports' });
  const rows: Record<ReportsView, ReportRows> = {
    pending: {
      data: (pending.data ?? []).map((r) => ({
        key: `${r.lesson_id}:${r.student.id}`,
        row: <PendingReportRow row={r} tz={tz} />,
      })),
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
      data: boardStudents(me.data?.students ?? [], 'all').map((s) => ({
        key: s.id,
        row: <StudentHistoryRow student={s} />,
      })),
      loaded: me.data !== undefined,
      failed: me.isError,
      empty: t.teacherDash.noStudents,
      refreshing: me.isRefetching,
      refresh: () => void me.refetch(),
    },
  };
  return { view, setView, shown: rows[view] };
}
