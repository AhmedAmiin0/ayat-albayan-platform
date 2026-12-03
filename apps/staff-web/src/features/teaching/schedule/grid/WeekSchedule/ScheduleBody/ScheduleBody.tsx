import { EmptyState, FormAlert, ListSkeleton, cn, t } from '@ab/web-kit';
import { DayBoard } from '@/features/teaching/schedule/grid/DayBoard';
import { WeekGrid } from '@/features/teaching/schedule/grid/WeekGrid';
import type { ScheduleBodyProps } from './ScheduleBody.types';

export function ScheduleBody({ query, rows, view, onOpen }: ScheduleBodyProps) {
  if (query.isError) return <FormAlert>{t.schedule.loadError}</FormAlert>;
  if (!query.data) return <ListSkeleton />;
  if (rows.length === 0) {
    return (
      <EmptyState
        title={query.data.teachers.length === 0 ? t.teachers.empty : t.booking.noTeachers}
      />
    );
  }
  return (
    <div
      aria-busy={query.isPlaceholderData || undefined}
      className={cn(query.isPlaceholderData && 'opacity-60')}
    >
      {view.day ? (
        <DayBoard day={view.day} rows={rows} now={view.now} onOpen={onOpen} />
      ) : (
        <WeekGrid
          week={view.week}
          today={view.today}
          lessons={rows.flatMap((r) => [...r.days.values()].flat())}
          teachers={rows.map((r) => r.teacher)}
          now={view.now}
          onOpen={onOpen}
        />
      )}
    </div>
  );
}
