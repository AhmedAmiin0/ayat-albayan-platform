import type { MaterialLessonKind } from './teacher-panel.schemas';

/** A family's reschedule request waiting for the teacher's answer, from her lesson list. */
export interface FamilyRequest {
  requestId: string;
  lessonId: string;
  /** The lesson's current start. */
  startsAt: string;
  proposedStartsAt: string;
  /** What the family wrote with the request. */
  note: string | null;
}

/** A lesson the teacher may attach materials to: the next one (the default) or the last held. */
export interface MaterialLesson {
  kind: MaterialLessonKind;
  lessonId: string;
  startsAt: string;
}

/** The part of the chat's lesson window the panel reads. */
export interface PanelWindow {
  next: { lesson_id: string; starts_at: string } | null;
  server_now: string;
}
