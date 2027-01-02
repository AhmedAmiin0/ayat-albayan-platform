import { RefreshControl, ScrollView } from 'react-native';
import { space } from '@ab/mobile-kit';
import { AgendaDayView, PeriodGate } from '@/calendar';
import { missingReportChip } from '@/core/lib/reports';
import type { TeacherDayProps } from './TeacherDay.types';
import { useTeacherDay } from './use-teacher-day';

/** Her day as the week used to show each day: its lessons, or the faint empty line. */
export function TeacherDay(props: TeacherDayProps) {
  const d = useTeacherDay(props);
  return (
    <PeriodGate read={props.s.lessons} fresh>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: space[5] + d.inset }}
        refreshControl={<RefreshControl {...props.s.pull} />}
      >
        <AgendaDayView
          day={d.day}
          today={props.s.date === props.s.today}
          available={d.available}
          onReschedule={d.noMove}
          onOpen={props.s.details.open}
          word={missingReportChip}
        />
      </ScrollView>
    </PeriodGate>
  );
}
