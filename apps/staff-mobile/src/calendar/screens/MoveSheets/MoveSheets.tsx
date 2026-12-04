import type { LessonView } from '@ab/schedule';
import { EditTimeSheet } from '@/edit-time';
import { RescheduleSheet } from '@/teaching';

/** The reschedule and edit-time sheets a calendar screen opens over the lesson details. */
export function MoveSheets({ s }: {
  s: {
    moving: LessonView | null;
    setMoving: (lesson: LessonView | null) => void;
    editing: LessonView | null;
    setEditing: (lesson: LessonView | null) => void;
  };
}) {
  return (
    <>
      <RescheduleSheet lesson={s.moving} onClose={() => s.setMoving(null)} />
      <EditTimeSheet lesson={s.editing} onClose={() => s.setEditing(null)} />
    </>
  );
}
