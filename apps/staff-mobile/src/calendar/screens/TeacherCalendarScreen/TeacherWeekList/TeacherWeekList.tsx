import { FlatList } from 'react-native';
import { t, ErrorState } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AgendaDayView } from '@/calendar/agenda/AgendaDayView';
import type { TeacherCalendarState } from '@/calendar/screens/TeacherCalendarScreen/TeacherCalendarScreen.types';

/** A new week has no data yet: it says it is loading rather than show a blank screen. */
export function TeacherWeekList({ s }: { s: TeacherCalendarState }) {
  const { lessons } = s;
  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 24 }}
      data={s.days}
      keyExtractor={(day) => day.date}
      extraData={s.cycle}
      ListHeaderComponent={s.noLessons ? <Note>{t.schedule.emptyTeacher}</Note> : null}
      renderItem={({ item }) => (
        <AgendaDayView
          day={item}
          today={item.date === s.today}
          available={s.available(item.date)}
          onReschedule={s.setMoving}
          onEditTime={s.setEditing}
          onOpen={s.details.open}
        />
      )}
      refreshing={lessons.isRefetching}
      onRefresh={s.refresh}
      ListEmptyComponent={
        lessons.isPending ? (
          <Note>{t.common.loading}</Note>
        ) : (
          <ErrorState onRetry={() => void lessons.refetch()} />
        )
      }
    />
  );
}
