import { router } from 'expo-router';
import { View } from 'react-native';
import { t, BackButton, Notice, Screen, ScreenHeader, space } from '@ab/mobile-kit';
import { FilterButton, FilterChips } from '@/core/ui/filters';
import { DayStyleToggle } from '@/calendar/compact/DayStyleToggle';
import { SchedulePeriod } from '@/calendar/overview/SchedulePeriod';
import { PaneNote } from '@/calendar/views/PaneNote';
import { adminScheduleView } from '@/calendar/views/view-stores';
import { AdminPane } from './AdminPane';
import { ScheduleSheets } from './ScheduleSheets';
import { useDayScheduleScreen } from './use-day-schedule-screen';

interface DayScheduleScreenProps {
  back?: boolean;
  initialDate?: string;
}

/** R-SCH-01, R-TCH-02: the day by teacher or compact, the week and the month calendars. */
export function DayScheduleScreen({ back = false, initialDate }: DayScheduleScreenProps) {
  const s = useDayScheduleScreen(initialDate);
  return (
    <Screen list>
      <ScreenHeader
        title={t.schedule.nav}
        subtitle={s.subtitle}
        leading={back ? <BackButton onPress={() => router.back()} /> : undefined}
        trailing={
          <View style={{ flexDirection: 'row', gap: space[1] }}>
            {s.period === 'day' ? <DayStyleToggle store={adminScheduleView} /> : null}
            <FilterButton count={s.filters.count} onPress={s.filters.show} />
          </View>
        }
      />
      <SchedulePeriod
        period={s.period}
        date={s.date}
        today={s.today}
        onDate={s.setDate}
        onPeriod={s.setPeriod}
      />
      <FilterChips chips={s.filters.chips} />
      {s.action.notice ? <Notice message={s.action.notice} /> : null}
      <PaneNote read={s.read} />
      <AdminPane s={s} />
      <ScheduleSheets {...s} />
    </Screen>
  );
}
