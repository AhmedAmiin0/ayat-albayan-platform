import { router } from 'expo-router';
import { View } from 'react-native';
import { BackButton, FilterPills, Screen, ScreenHeader, space, t } from '@ab/mobile-kit';
import { PaneNote, SchedulePeriod } from '@/calendar';
import { zoneNote } from '@/core/lib/clock';
import { SalesLessonSheet } from '@/sales/sales/components/SalesLessonSheet';
import { SalesPane } from './SalesPane';
import { useSalesScheduleScreen } from './use-sales-schedule-screen';

/** She may move or cancel any lesson not over, one at a time (docs/16 row 37). */
export function SalesScheduleScreen({ asTab = false }: { asTab?: boolean }) {
  const s = useSalesScheduleScreen();
  return (
    <Screen list>
      <ScreenHeader
        title={t.sales.academySchedule.title}
        size="h2"
        connecting
        subtitle={zoneNote(s.tz)}
        leading={asTab ? undefined : <BackButton onPress={() => router.back()} />}
      />
      <View style={{ gap: space[2] }}>
        <SchedulePeriod
          period={s.period}
          date={s.date}
          today={s.today}
          onDate={s.setDate}
          onPeriod={s.setPeriod}
        />
        <FilterPills
          accessibilityLabel={t.schedule.teacherFilter}
          items={s.pills}
          value={s.teacherId}
          onChange={s.setTeacherId}
        />
      </View>
      <PaneNote read={s.read} />
      <SalesPane s={s} />
      <SalesLessonSheet lesson={s.details.lesson} onClose={s.details.close} />
    </Screen>
  );
}
