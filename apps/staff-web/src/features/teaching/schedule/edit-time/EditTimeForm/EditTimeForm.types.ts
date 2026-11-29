import type { LessonView, TimeEditMode } from '@ab/schedule';
import type { TimeChoice } from '@/features/teaching/schedule/edit-time/edit-time';
import type { useEditTimeForm } from './use-edit-time-form';

export interface EditTimeFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
}

/** The month and payout status a closed payout month names. */
export interface PayoutLock {
  month: string;
  status: string;
}

export interface EditTimeSaveOptions {
  lesson: LessonView;
  mode: TimeEditMode;
  choice: TimeChoice & { reason: string };
  notify: boolean;
  onDone: (message: string) => void;
}

export interface SubmitState {
  changed: boolean;
  durationMin: number;
  stale: boolean;
  locked: boolean;
  pending: boolean;
}

export type EditTimeFormState = ReturnType<typeof useEditTimeForm>;
