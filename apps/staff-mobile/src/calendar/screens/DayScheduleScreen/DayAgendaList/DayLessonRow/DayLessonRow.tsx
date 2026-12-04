import type { LessonView } from '@ab/schedule';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import { DayRowActions } from '@/calendar/screens/DayScheduleScreen/DayRowActions';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';

export function DayLessonRow({ s, lesson }: { s: DayScheduleState; lesson: LessonView }) {
  return (
    <AgendaLessonRow lesson={lesson} onReschedule={s.setMoving}
      actions={<DayRowActions s={s} lesson={lesson} />} onOpen={s.details.open} />
  );
}
