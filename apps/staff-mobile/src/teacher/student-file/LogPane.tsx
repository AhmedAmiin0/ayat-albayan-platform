import { fillSlots, logReportAction, type LogReportAction } from '@ab/client-core';
import type { AttendanceTableRow, StudentAttendanceTable } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { useClockCycle } from '@/core/lib/clock';
import { EmptyState, ErrorState, LazyList, t, useNow } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { studentReportHref } from '@/core/ui/lists/ReportRows';
import { AttendanceLogHead, AttendanceLogRow } from '@/sales/sales';
import { useTeacherAttendance } from '@/teacher/board/teacher-board-api';
import { UpcomingLessons } from './UpcomingLessons';

const keyOf = (row: AttendanceTableRow) => row.lesson_id;

/** The report cell's word for her action on a row (docs/47). */
const LABEL: Record<LogReportAction, () => string> = {
  edit: () => t.reports.edit,
  view: () => t.reports.view,
  write: () => t.teacherBoard.writeReport,
};

const isLeft = (row: AttendanceTableRow) => (row.reports_left ?? []).length > 0;

/** The report cell: who is left once this student's is sent, else her own action here. */
function reportWord(row: AttendanceTableRow, action: LogReportAction | null): string | null {
  if (!isLeft(row)) return action && LABEL[action]();
  const names = (row.reports_left ?? []).map((s) => s.name).join(t.common.listSeparator);
  return fillSlots(t.reports.group.left, { names });
}

interface LogRowProps {
  row: AttendanceTableRow;
  /** Whose file this is. */
  studentId: string;
  index: number;
  at: { now: Date; tz: string; cycle: ClockCycle };
}

/** A past lesson: a row she can write, edit or view a report of opens its form; others do not. */
function LogRow({ row, studentId, index, at }: LogRowProps) {
  const action = logReportAction(row, at.now);
  const opens = row.reports_left?.[0]?.id ?? studentId;
  const openRow = () =>
    router.push(studentReportHref({ lessonId: row.lesson_id, studentId: opens }));
  return (
    <AttendanceLogRow
      row={row}
      striped={index % 2 === 1}
      cycle={at.cycle}
      tz={at.tz}
      onOpen={action ? openRow : undefined}
      reportLabel={reportWord(row, action)}
    />
  );
}

interface MonthHeadProps {
  data: StudentAttendanceTable | undefined;
  month: string | null;
  onMonth: (month: string) => void;
  tz: string;
  failed: boolean;
  retry: () => void;
}

/** The month pills and totals once the month arrives; loading, or a retry when it failed. */
function MonthHead({ data, month, onMonth, tz, failed, retry }: MonthHeadProps) {
  if (data) {
    const chosen = month ?? data.month;
    return <AttendanceLogHead data={data} month={chosen} onMonth={onMonth} tz={tz} wideReport />;
  }
  return failed ? <ErrorState onRetry={retry} /> : <Note>{t.common.loading}</Note>;
}

interface LogPaneProps {
  id: string;
  /** The head's next 14 days. */
  upcoming: AttendanceTableRow[];
  /** Her zone (teachers.tz): the API buckets the months in it. */
  tz: string;
  /** The file's top (lesson panel, course, tabs): it scrolls with the log, so the screen does. */
  header?: ReactNode;
}

/** Next 14 days, then the month log (docs/46 C5, docs/47); dates in her zone. */
export function LogPane({ id, upcoming, tz, header }: LogPaneProps) {
  const cycle = useClockCycle();
  const now = useNow();
  const [month, setMonth] = useState<string | null>(null);
  const log = useTeacherAttendance(id, month);
  const retry = () => void log.refetch();
  const at = { now, tz, cycle };
  return (
    <LazyList
      accessibilityLabel={t.teacherBoard.attendanceLog}
      data={log.data?.items ?? []}
      keyExtractor={keyOf}
      tabBar={false}
      extraData={`${cycle}:${tz}:${now.getTime()}`}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          {header}
          <UpcomingLessons rows={upcoming} tz={tz} cycle={cycle} />
          <MonthHead
            data={log.data}
            month={month}
            onMonth={setMonth}
            tz={tz}
            failed={log.isError}
            retry={retry}
          />
        </View>
      }
      renderItem={({ item, index }) => <LogRow row={item} studentId={id} index={index} at={at} />}
      refreshing={log.isRefetching}
      onRefresh={retry}
      ListEmptyComponent={log.data ? <EmptyState title={t.sales.student.log.empty} /> : null}
    />
  );
}
