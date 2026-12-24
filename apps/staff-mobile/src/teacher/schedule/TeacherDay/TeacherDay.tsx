import { RefreshControl, ScrollView } from 'react-native';
import { space } from '@ab/mobile-kit';
import { AgendaDayView, PeriodGate } from '@/calendar';
import type { TeacherDayProps } from './TeacherDay.types';
import { useTeacherDay } from './use-teacher-day';

/** The API never offers a teacher `reschedule`, so this is a no-op. */
const noMove = () => undefined;

/** Her day as the week used to show each day: its lessons, or the faint empty line. */
export function TeacherDay(props: TeacherDayProps) {
  const d = useTeacherDay(props);
  return (
    <PeriodGate read={props.s.lessons}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: space[5] + d.inset }}
        refreshControl={<RefreshControl {...props.s.pull} />}
      >
        <AgendaDayView
          day={d.day}
          today={props.s.date === props.s.today}
          available={d.available}
          onReschedule={noMove}
          onOpen={props.s.details.open}
        />
      </ScrollView>
    </PeriodGate>
  );
}
