import { router } from 'expo-router';
import { t, BackButton, PeriodSwitcher, Screen, ScreenHeader } from '@ab/mobile-kit';
import { addDays, weekLabel, weekStart } from '@/calendar/lib/week';
import { TeacherLessonSheet } from './TeacherLessonSheet';
import { TeacherWeekList } from './TeacherWeekList';
import { useTeacherCalendarScreen } from './use-teacher-calendar-screen';

/** R-TCH-02, R-SCH-01: offline the saved week stays with its last update time. */
export function TeacherCalendarScreen() {
  const s = useTeacherCalendarScreen();
  return (
    <Screen>
      <ScreenHeader
        title={s.title}
        subtitle={s.subtitle}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <PeriodSwitcher
        label={weekLabel(s.start)}
        current={s.start === weekStart(s.today)}
        prevLabel={t.schedule.prevWeek}
        nextLabel={t.schedule.nextWeek}
        onPrev={() => s.setStart(addDays(s.start, -7))}
        onNext={() => s.setStart(addDays(s.start, 7))}
        onToday={() => s.setStart(weekStart(s.today))}
      />
      <TeacherWeekList s={s} />
      <TeacherLessonSheet s={s} />
    </Screen>
  );
}
