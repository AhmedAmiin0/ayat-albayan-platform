import { FilterPills, LazyList, t } from '@ab/mobile-kit';
import { CompactLessonRow, type CompactLesson } from '@/calendar/compact/CompactLessonRow';
import type { CompactDayProps } from './CompactDay.types';
import { DayEmpty } from './DayEmpty';
import { useCompactDay } from './use-compact-day';

/** The day as one short row per lesson over all teachers, in time order, under status pills. */
export function CompactDay<L extends CompactLesson>(props: CompactDayProps<L>) {
  const c = useCompactDay(props);
  return (
    <>
      {props.header}
      <FilterPills
        accessibilityLabel={t.sales.academySchedule.status.label}
        items={c.pills}
        value={c.status}
        onChange={c.setStatus}
      />
      <LazyList
        testID="day-board"
        accessibilityLabel={t.schedule.dayBoard}
        data={c.shown}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => (
          <CompactLessonRow lesson={item} onOpen={props.onOpen} hideStatus={c.hideStatus} />
        )}
        refreshing={props.refreshing}
        onRefresh={props.onRefresh}
        ListEmptyComponent={
          <DayEmpty
            kind={c.empty.kind}
            title={c.empty.title}
            errorMessage={props.errorMessage}
            onRetry={props.onRetry}
          />
        }
      />
    </>
  );
}
