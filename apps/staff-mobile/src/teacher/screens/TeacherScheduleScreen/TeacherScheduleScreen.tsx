import { router } from 'expo-router';
import { t, Screen, ScreenHeader } from '@ab/mobile-kit';
import { PaneNote, SchedulePeriod } from '@/calendar';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { ScheduleSheet } from '@/teacher/schedule/ScheduleSheet';
import { TeacherPane } from '@/teacher/schedule/TeacherPane';
import { useTeacherScheduleScreen } from './use-teacher-schedule-screen';

/** Availability lives in more because the tab bar holds five; this is its shortcut. */
const AVAILABILITY_HREF = '/teacher/more/availability';

const toAvailability = () => router.push(AVAILABILITY_HREF);

/** Day, week and month (R-TCH-03, R-SCH-08) in her days and clock (docs/34). */
export function TeacherScheduleScreen() {
  const s = useTeacherScheduleScreen();
  return (
    <Screen list>
      <ScreenHeader
        title={t.teacherNav.calendar}
        subtitle={s.subtitle}
        trailing={<PillButton label={t.availability.title} onPress={toAvailability} />}
      />
      <SchedulePeriod
        period={s.period}
        date={s.date}
        today={s.today}
        onDate={s.setDate}
        onPeriod={s.setPeriod}
      />
      <PaneNote read={s.lessons} />
      <TeacherPane s={s} />
      <ScheduleSheet lesson={s.details.lesson} onClose={s.details.close} />
    </Screen>
  );
}
