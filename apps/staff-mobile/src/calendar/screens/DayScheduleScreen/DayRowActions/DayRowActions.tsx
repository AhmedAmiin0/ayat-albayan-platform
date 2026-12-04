import type { LessonView } from '@ab/schedule';
import { LessonRowActions } from '@/calendar/agenda/LessonRowActions';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';

export function DayRowActions({ s, lesson, onLeave }: {
  s: DayScheduleState;
  lesson: LessonView;
  onLeave?: () => void;
}) {
  return (
    <LessonRowActions lesson={lesson} action={s.action} onReschedule={s.setMoving}
      onEditTime={s.setEditing} onLeave={onLeave} />
  );
}
