import { JoinAround } from '@/classroom';
import { LessonDetailsSheet } from '@/calendar/details/LessonDetailsSheet';
import { MoveSheets } from '@/calendar/screens/MoveSheets';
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
      sheets={<MoveSheets s={s} />}
    />
  );
}
