import type { SalesScheduleLesson } from '@ab/shared';
import { zoneNote } from '@/core/lib/clock';
import { router } from 'expo-router';
import {
  BackButton,
  EmptyState,
  ErrorState,
  LazyList,
  Screen,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { SalesLessonRow } from '@/sales/sales/components/SalesLessonRow';
import { SalesLessonSheet } from '@/sales/sales/components/SalesLessonSheet';
import { SchedulePeriod } from '@/calendar/overview/SchedulePeriod';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';
import { ScheduleFilters } from './ScheduleFilters';
import type { SalesScheduleScreenProps } from './SalesScheduleScreen.types';
import { useSalesScheduleScreen } from './use-sales-schedule-screen';

/** She may move or cancel any lesson not over, one at a time (docs/16 row 37). */
export function SalesScheduleScreen({ asTab = false }: SalesScheduleScreenProps) {
  const s = useSalesScheduleScreen();
  const row = ({ item }: { item: SalesScheduleLesson }) => (
    <SalesLessonRow lesson={item} onOpen={s.details.open} hideStatus={s.hideStatus} />
  );
  return (
    <Screen list>
      <ScreenHeader
        title={t.sales.academySchedule.title}
        size="h2"
        connecting
        subtitle={zoneNote(s.tz)}
        leading={asTab ? undefined : <BackButton onPress={() => router.back()} />}
      />
      <ScheduleFilters
        period={<SchedulePeriod view="day" date={s.date} today={s.today} onDate={s.setDate} />}
        teachers={s.teachers}
        teacherId={s.teacherId}
        onTeacher={s.setTeacherId}
        statuses={s.statuses}
        status={s.status}
        onStatus={s.setStatus}
      />
      <LazyList
        testID="day-board"
        accessibilityLabel={t.schedule.dayBoard}
        data={s.lessons}
        keyExtractor={(l) => l.id}
        renderItem={row}
        refreshing={s.pull.refreshing}
        onRefresh={s.pull.onRefresh}
        ListEmptyComponent={
          <ListEmptySlot
            loaded={s.day.data !== undefined}
            failed={s.day.isError}
            empty={<EmptyState title={s.emptyTitle} />}
            error={<ErrorState message={t.sales.loadFailed} onRetry={s.retry} />}
          />
        }
      />
      <SalesLessonSheet lesson={s.details.lesson} onClose={s.details.close} />
    </Screen>
  );
}
