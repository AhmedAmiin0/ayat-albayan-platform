import type { AttendanceTableRow, TeacherAttendanceTable, TeacherLogRow } from '@ab/shared';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { useClockCycle } from '@/core/lib/clock';
import { EmptyState, ErrorState, LazyList, t, useNow } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AttendanceLogHead } from '@/sales/sales';
import { useTeacherAttendance } from '@/teacher/board/teacher-board-api';
import { LogRow } from './LogRow';
import { UpcomingLessons } from './UpcomingLessons';

const keyOf = (row: TeacherLogRow) => row.lesson_id;

interface MonthHeadProps {
  data: TeacherAttendanceTable | undefined;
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
