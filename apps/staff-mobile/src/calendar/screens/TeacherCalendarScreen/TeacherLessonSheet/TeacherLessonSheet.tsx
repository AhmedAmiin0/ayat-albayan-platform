import { JoinAround } from '@/classroom';
import { EditTimeSheet } from '@/edit-time';
import { RescheduleSheet } from '@/teaching';
import { RowDefaultActions } from '@/calendar/agenda/RowDefaultActions';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';
import type { TeacherCalendarState } from '@/calendar/screens/TeacherCalendarScreen/TeacherCalendarScreen.types';

export function TeacherLessonSheet({ s }: { s: TeacherCalendarState }) {
  return (
    <LessonDetailsSheet
      lesson={s.details.lesson}
      role="admin"
      onClose={s.details.close}
      actions={(l) => (
        <JoinAround lesson={l}>
          <RowDefaultActions lesson={l} onReschedule={s.setMoving} onEditTime={s.setEditing} />
        </JoinAround>
      )}
      sheets={
        <>
          <RescheduleSheet lesson={s.moving} onClose={() => s.setMoving(null)} />
          <EditTimeSheet lesson={s.editing} onClose={() => s.setEditing(null)} />
        </>
      }
    />
  );
}
