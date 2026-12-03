import type { CancelBy, LessonView, RescheduleScope } from '@ab/schedule';
import type { SubmitEvent } from 'react';
import type { CorrectBy } from '@/features/teaching/schedule/correct/correct-by';

export interface CancelFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
  /** This lesson only, preselected by `correction`; the API records or corrects auto-held. */
  correction?: CorrectBy | undefined;
}

export interface CancelFormState {
  title: string;
  showScope: boolean;
  ruleAllowed: boolean;
  byOptions: readonly CancelBy[];
  onBack: () => void;
  scope: RescheduleScope;
  setScope: (scope: RescheduleScope) => void;
  by: CancelBy;
  setBy: (by: CancelBy) => void;
  reason: string;
  onReason: (reason: string) => void;
  missing: boolean;
  pending: boolean;
  error: string | null;
  onSubmit: (e: SubmitEvent<HTMLFormElement>) => void;
}
