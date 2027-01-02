import { JoinAround } from '@/classroom';
import { EditTimeSheet } from '@/edit-time';
import { RescheduleSheet, StudentPlaceActions } from '@/teaching';
import { LessonRowActions } from '@/calendar/agenda/LessonRowActions';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';
import { ScheduleFilterSheet } from '@/calendar/overview/ScheduleFilterSheet';
import type { ScheduleSheetsProps } from './ScheduleSheets.types';

/** The filter sheet, and the details sheet with every action of the lesson a row opened. */
export function ScheduleSheets({ filters, details, action, ...move }: ScheduleSheetsProps) {
  return (
    <>
      <ScheduleFilterSheet
        open={filters.open}
        filter={filters.filter}
        onFilter={filters.setFilter}
        onClose={filters.hide}
        teachers={filters.teachers}
      />
      <LessonDetailsSheet
        lesson={details.lesson}
        role="admin"
        onClose={details.close}
        actions={(l) => (
          <JoinAround lesson={l}>
            <LessonRowActions
              lesson={l}
              action={action}
              onReschedule={move.setMoving}
              onEditTime={move.setEditing}
              onLeave={details.close}
            />
            <StudentPlaceActions lesson={l} />
          </JoinAround>
        )}
        sheets={
          <>
            <RescheduleSheet lesson={move.moving} onClose={() => move.setMoving(null)} />
            <EditTimeSheet lesson={move.editing} onClose={() => move.setEditing(null)} />
          </>
        }
      />
    </>
  );
}
