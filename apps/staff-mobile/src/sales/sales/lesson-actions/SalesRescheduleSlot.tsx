import type { SalesScheduleLesson } from '@ab/shared';
import { ConflictNotice } from '@/booking';
import { t, ErrorLine } from '@ab/mobile-kit';
import { LessonSlotPicker, type rescheduleFailure } from '@/teaching';

interface SalesRescheduleSlotProps {
  lesson: SalesScheduleLesson;
  durationMin: number | null;
  tz: string;
  value: string | null;
  failure: ReturnType<typeof rescheduleFailure> | null;
  onPick: (slot: string | null) => void;
}

/** The new start: a clash lists its lessons, a lesson without a length cannot move. */
export function SalesRescheduleSlot(props: SalesRescheduleSlotProps) {
  const { lesson, durationMin, tz, value, failure, onPick } = props;
  if (durationMin === null) return <ErrorLine message={t.reschedule.badDuration} />;
  if (failure?.kind === 'conflict') {
    return <ConflictNotice lines={failure.lines} onChangeSlot={() => onPick(null)} />;
  }
  return (
    <LessonSlotPicker
      lesson={lesson}
      durationMin={durationMin}
      tz={tz}
      value={value}
      onPick={onPick}
      slotsPath="/sales/booking/slots"
    />
  );
}
