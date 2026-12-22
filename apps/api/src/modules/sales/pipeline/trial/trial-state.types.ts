import type { Attendance, LessonStatus } from '@ab/catalog';

/** One trial-shaped lesson of a lead's family, as crm_pipeline_trials reads it. */
export interface TrialLesson {
  status: LessonStatus;
  attendance: Attendance | null;
  starts_at: string;
  ends_at: string;
}
