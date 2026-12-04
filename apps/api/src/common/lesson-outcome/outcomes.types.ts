import type { LessonStatus } from '@ab/catalog';
import type { StatusRouteEvent } from '@ab/schedule';

export interface OutcomeInput {
  lesson: { id: string; status: LessonStatus; starts_at: string };
  /** The lesson's own new status (applyLessonEvent of the lesson-wide event). */
  to: LessonStatus;
  event: StatusRouteEvent;
  /** Per-student events in a group / sibling lesson; the others follow `event` (R-STU-04). */
  students?: readonly { studentId: string; event: StatusRouteEvent }[];
  now: Date;
  /** settings.late_cancel_hours; null = OFF. */
  lateCancelHours: number | null;
}
