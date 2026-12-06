import type { LessonTimeEdit, LessonView, TimeEditMode, TimeEditResult } from '@ab/schedule';
import type { UseMutationResult } from '@tanstack/react-query';

export interface EditTimeFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
}

/** The picks on the teacher's clock, as the form holds them. */
export interface EditDraft {
  date: string;
  time: string;
  durationMin: number;
  reason: string;
  notify: boolean;
  /** The reason to save over a clash, set only by the conflict notice's own send. */
  override: string;
}

export interface EditTarget {
  lesson: LessonView;
  mode: TimeEditMode;
}

/** The month and status a closed payout month names. */
export interface PayoutLock {
  month: string;
  status: string;
}

/** The time edit's send; a clash, a closed month or a stale time stay in it for their notices. */
export type EditSave = UseMutationResult<TimeEditResult, Error, LessonTimeEdit>;
