import type { LessonView, RescheduleScope } from '@ab/schedule';

export interface RescheduleFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
  /** The week the grid opens on (a family's asked time); default the lesson's own. */
  near?: string;
}

export interface RescheduleMoveInput {
  lesson: LessonView;
  scope: RescheduleScope;
  startsAt: string | null;
  byday: number[];
  reason: string;
  onDone: (message: string) => void;
}

export interface DayChoice {
  fixed: number;
  value: number[];
}
