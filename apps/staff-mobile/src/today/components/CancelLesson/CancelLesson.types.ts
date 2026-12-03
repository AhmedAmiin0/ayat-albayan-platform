import type { CancelBy, CancelRequest, LessonView } from '@ab/schedule';

export interface CancelLessonProps {
  lesson: LessonView;
  onSubmit: (cancel: CancelRequest) => void;
  onClose: () => void;
}

export type CancelScope = CancelRequest['scope'];

export interface CancelDraft {
  scope: CancelScope;
  by: CancelBy | '';
  reason: string;
}
