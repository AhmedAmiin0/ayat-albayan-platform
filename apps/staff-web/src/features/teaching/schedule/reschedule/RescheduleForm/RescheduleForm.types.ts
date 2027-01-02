import type { LessonView, RescheduleScope } from '@ab/schedule';

export interface RescheduleFormProps {
  lesson: LessonView;
  onBack: () => void;
  /** Where back goes; default the lesson's own details, which the schedule opens this form in. */
  backLabel?: string;
  onDone: (message: string) => void;
  /** The week the grid opens on (a family's asked time); default the lesson's own. */
  near?: string;
  /** Opened from the page of a leave: it is moved in that leave's name, which reads a refusal. */
  fromLeave?: FromLeave | undefined;
}

interface FromLeave {
  timeOffId: string;
  onRefused: (error: unknown) => void;
  /** Moved, but its hour had come by then: the office has to phone. */
  onUntold: () => void;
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
