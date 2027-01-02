import type { TimeOff } from '@ab/shared';
import type { TimeOffDraft } from '@/features/people/teachers/time-off/time-off';

export interface TimeOffDialogProps {
  teacherId: string;
  /** The teacher's zone, whose days these are while the leave part is on. */
  tz?: string | undefined;
  /** The entry to change; absent to add one. */
  off?: TimeOff;
  onClose: () => void;
}

export type DraftPatch = Partial<TimeOffDraft>;

/** What is wrong with the days, by the day it is said at. */
export type DayErrors = Partial<Record<'from' | 'to', string>>;
