import { router } from 'expo-router';
import { t, BackButton, Screen, ScreenHeader, Notice } from '@ab/mobile-kit';
import { SchedulePeriod } from '@/calendar/overview/SchedulePeriod';
// The sheet loads before the list: the other order trips the @/inbox import cycle in tests.
import { DayLessonSheet } from './DayLessonSheet';
import { useDayScheduleScreen } from './use-day-schedule-screen';
import { DayAgendaList } from './DayAgendaList';

/** R-SCH-01, R-TCH-02: every teacher even with nothing booked; fetched once per week. */
export function DayScheduleScreen({
  back = false, initialDate,
}: { back?: boolean; initialDate?: string }) {
  const s = useDayScheduleScreen(initialDate);
  return (
    <Screen list>
      <ScreenHeader
        title={t.schedule.nav}
        subtitle={s.subtitle}
        leading={back ? <BackButton onPress={() => router.back()} /> : undefined}
      />
      <SchedulePeriod view={s.view} date={s.date} today={s.today} onDate={s.setDate} />
      {s.action.notice ? <Notice message={s.action.notice} /> : null}
      <DayAgendaList s={s} />
      <DayLessonSheet s={s} />
    </Screen>
  );
}
