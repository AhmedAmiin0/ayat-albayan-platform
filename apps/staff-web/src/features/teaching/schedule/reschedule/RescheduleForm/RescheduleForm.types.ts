import type { LessonView, RescheduleScope } from '@ab/schedule';

export interface RescheduleFormProps {
  lesson: LessonView;
  onBack: () => void;
  onDone: (message: string) => void;
  /** The week the grid opens on (a family's asked time); default the lesson's own. */
  near?: string;
}

/** The move as picked; '' is no slot yet, a null byday is the old rule's days (seriesDays). */
export interface MoveDraft {
  scope: RescheduleScope;
  startsAt: string;
  byday: number[] | null;
  reason: string;
  /** The reason to book over a clash, set only by the conflict notice's own send. */
  override: string;
}
