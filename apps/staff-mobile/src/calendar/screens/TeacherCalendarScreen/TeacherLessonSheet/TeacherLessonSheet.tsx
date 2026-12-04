import { JoinAround } from '@/classroom';
import { RowDefaultActions } from '@/calendar/agenda/RowDefaultActions';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';
import { MoveSheets } from '@/calendar/screens/MoveSheets';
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
      sheets={<MoveSheets s={s} />}
    />
  );
}
