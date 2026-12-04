import { JoinAround } from '@/classroom';
import { EditTimeSheet } from '@/edit-time';
import { RescheduleSheet } from '@/teaching';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';
import { DayRowActions } from '@/calendar/screens/DayScheduleScreen/DayRowActions';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';

export function DayLessonSheet({ s }: { s: DayScheduleState }) {
  return (
    <LessonDetailsSheet
      lesson={s.details.lesson}
      role="admin"
      onClose={s.details.close}
      actions={(l) => (
        <JoinAround lesson={l}>
          <DayRowActions s={s} lesson={l} onLeave={s.details.close} />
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
