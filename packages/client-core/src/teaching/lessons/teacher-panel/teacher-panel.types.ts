import type { Call } from '../../../core/http';
import type { TeacherLessonProblem } from '../lesson-moves';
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

/** The panel's words for a family request (teacherLessonPanel of ar.json / en.json). */
export interface FamilyRequestWords {
  /** «{time}»: the lesson's current start. */
  request: string;
  /** «{time}»: the start the family asked for. */
  requestTo: string;
  /** «{note}»: the family's own words. */
  requestNote: string;
  answered: string;
  errors: Readonly<Record<TeacherLessonProblem, string>>;
}

export interface FamilyRequestsInput {
  call: Call;
  studentId: string;
  /** The chat window read's server_now: it decides the days the lesson read covers. */
  serverNow: string | undefined;
  words: FamilyRequestWords;
  /** An instant in the teacher's zone (packages/time formatters in each app). */
  when: (iso: string) => string;
  /** After an answer: the panel's notice. */
  onDone: (message: string) => void;
}

export interface FamilyRequestItem {
  requestId: string;
  /** «The guardian asked to move the lesson of Thursday 5:00 pm». */
  title: string;
  /** «Proposed time: Friday 6:00 pm». */
  proposed: string;
  /** The family's own note, in words, or null. */
  note: string | null;
}

export interface FamilyRequestsView {
  items: FamilyRequestItem[];
  accept: (requestId: string) => void;
  decline: (requestId: string, note?: string) => void;
  /** The request whose answer is on its way. */
  pendingId: string | null;
  /** Why the last answer was refused, in words. */
  error: string | null;
}

/** The panel's words for the materials lesson pick (teacherLessonPanel.resources). */
export interface MaterialLessonWords {
  /** «{time}»: the next lesson's start. */
  nextLesson: string;
  /** «{time}»: the last held lesson's start. */
  lastLesson: string;
  forLesson: string;
}

export interface MaterialLessonsInput {
  call: Call;
  studentId: string;
  /** The chat window's lesson: the next one, the default target. */
  next: { lesson_id: string; starts_at: string } | null;
  serverNow: string | undefined;
  words: MaterialLessonWords;
  when: (iso: string) => string;
}

export interface MaterialLessonsView {
  /** The lessons she may pick, in words; one or none: no choice to show. */
  options: { value: MaterialLessonKind; label: string }[];
  /** The lesson the materials go to; null with none to pick. */
  picked: MaterialLesson | null;
  pick: (kind: MaterialLessonKind) => void;
  label: string;
}
