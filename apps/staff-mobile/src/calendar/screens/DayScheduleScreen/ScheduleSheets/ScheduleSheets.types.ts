import type { LessonView } from '@ab/schedule';
import type { useDayScheduleScreen } from '@/calendar/screens/DayScheduleScreen/use-day-schedule-screen';

/** The screen's state the sheets read: its filter, the open lesson and the move or edit. */
export type ScheduleSheetsProps = Pick<
  ReturnType<typeof useDayScheduleScreen>,
  'filters' | 'details' | 'action' | 'setMoving' | 'setEditing'
> & {
  moving: LessonView | null;
  editing: LessonView | null;
};
