import type { LessonView, LessonWindowQuery } from '@ab/schedule';
import type { MaterialLessonKind } from './teacher-panel.schemas';
import type { FamilyRequest, MaterialLesson, PanelWindow } from './teacher-panel.types';

const DAY_MS = 86_400_000;
/** How far either side of today the panel looks for requests and the last held lesson. */
const PANEL_SPAN_DAYS = 30;
/** A lesson that took place: its report and materials belong to it. */
const HELD = new Set<string>(['completed', 'late']);

const dayOf = (iso: string): number => Math.floor(Date.parse(iso) / DAY_MS) * DAY_MS;
const iso = (ms: number): string => new Date(ms).toISOString();
const hasStudent = (lesson: LessonView, studentId: string): boolean =>
  lesson.students.some((s) => s.id === studentId);
const byStart = (a: { starts_at: string }, b: { starts_at: string }): number =>
  Date.parse(a.starts_at) - Date.parse(b.starts_at);

/**
 * Her lessons a month either side of the server's day (rule 22: the server's clock), cut at
 * whole UTC days so the query key holds all day and a card's refresh reuses it.
 */
export function panelLessonsWindow(serverNow: string): LessonWindowQuery {
  const day = dayOf(serverNow);
  const span = PANEL_SPAN_DAYS * DAY_MS;
  return { from: iso(day - span), to: iso(day + span) };
}

const requestOf = (lesson: LessonView): FamilyRequest[] => {
  const p = lesson.pending_proposal;
  if (p?.requested_by !== 'family') return [];
  const { id: requestId, proposed_starts_at: proposedStartsAt, note } = p;
  return [{ requestId, lessonId: lesson.id, startsAt: lesson.starts_at, proposedStartsAt, note }];
};

/**
 * The family's pending reschedule requests on this student's lessons, soonest lesson first: in a
 * WhatsApp chat the teacher sees no request card, so her student file shows them instead.
 */
export function familyRequestsOf(
  lessons: readonly LessonView[] | undefined,
  studentId: string,
): FamilyRequest[] {
  const mine = (lessons ?? []).filter((l) => hasStudent(l, studentId));
  return mine.slice().sort(byStart).flatMap(requestOf);
}

/** The latest held lesson of this student before `now` (the server's), else null. */
export function lastHeldOf(
  lessons: readonly LessonView[] | undefined,
  studentId: string,
  now: string | undefined,
): LessonView | null {
  if (!now) return null;
  const before = Date.parse(now);
  const held = (lessons ?? []).filter(
    (l) => hasStudent(l, studentId) && HELD.has(l.status) && Date.parse(l.starts_at) < before,
  );
  return held.slice().sort(byStart).at(-1) ?? null;
}

/**
 * Whether the window's lesson has started on the server's clock plus the time shown since the
 * read: from then the API refuses a move or a cancel (409 lesson_started).
 */
export function lessonStarted(window: PanelWindow | undefined, elapsedMs: number): boolean {
  const next = window?.next;
  if (!window || !next) return false;
  return Date.parse(window.server_now) + elapsedMs >= Date.parse(next.starts_at);
}

/** The picked lesson for materials, else the first one offered; null with none offered. */
export const pickedMaterial = (
  choices: readonly MaterialLesson[],
  kind: MaterialLessonKind,
): MaterialLesson | null => choices.find((c) => c.kind === kind) ?? choices[0] ?? null;

/** Where materials may go: the next lesson first (the default), then the last held one. */
export function materialLessons(
  next: { lesson_id: string; starts_at: string } | null,
  lastHeld: LessonView | null,
): MaterialLesson[] {
  const ahead: MaterialLesson[] = next
    ? [{ kind: 'next', lessonId: next.lesson_id, startsAt: next.starts_at }]
    : [];
  const past: MaterialLesson[] = lastHeld
    ? [{ kind: 'last', lessonId: lastHeld.id, startsAt: lastHeld.starts_at }]
    : [];
  return [...ahead, ...past];
}
