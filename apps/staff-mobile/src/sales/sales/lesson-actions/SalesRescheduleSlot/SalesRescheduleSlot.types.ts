import type { SalesScheduleLesson } from '@ab/shared';
import type { rescheduleFailure } from '@/teaching';

export interface SalesRescheduleSlotProps {
  lesson: SalesScheduleLesson;
  durationMin: number | null;
  tz: string;
  value: string | null;
  failure: ReturnType<typeof rescheduleFailure> | null;
  onPick: (slot: string | null) => void;
}
