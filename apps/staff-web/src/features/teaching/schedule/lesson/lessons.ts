import { counted } from '@ab/core';
import { joinNames } from '@ab/shared';
import type { LessonStatus } from '@ab/catalog';
import { type LessonView, needsConfirmation } from '@ab/schedule';
import { clockOf, sameClockAt, zonedPartsIn } from '@ab/time';
import { tzCity, t, locale } from '@ab/web-kit';
import type { Clock } from '@ab/web-kit';

// Pure view logic for lesson lists (R-SCH-01, R-SCH-03). No React, unit-tested.

/** Hidden unless showing closed lessons is on (docs/10 §5.1). */
const CLOSED: readonly LessonStatus[] = ['rescheduled', 'cancelled_by_teacher', 'cancelled_by_admin', 'excused'];

export function isClosedLesson(status: LessonStatus): boolean {
  return CLOSED.includes(status);
}

export interface LessonFilter {
  /** One status only; a closed status shows even with the toggle off (the admin asked for it). */
  status?: LessonStatus | undefined;
  showClosed?: boolean | undefined;
  /** Program filter as the set of teacher ids teaching it; undefined = every teacher. */
  teacherIds?: ReadonlySet<string> | undefined;
}

/** Works on full lessons and on the month's narrower ones. */
export function filterLessons<L extends Pick<LessonView, 'status'> & { teacher: { id: string } }>(
  lessons: readonly L[],
  f: LessonFilter,
): L[] {
  return lessons.filter((l) => {
    if (f.teacherIds && !f.teacherIds.has(l.teacher.id)) return false;
    if (f.status) return l.status === f.status;
    return f.showClosed === true || !isClosedLesson(l.status);
  });
}

const liveCount = (lessons: readonly LessonView[]): number =>
  lessons.filter((l) => !isClosedLesson(l.status)).length;

/**
 * The admin and teacher weeks count what will or did take place, labelled, also while closed
 * lessons are shown (T-DATA-8); nothing for an empty or unloaded week.
 */
export function liveCountText(lessons: readonly LessonView[] | undefined): string | null {
  return lessons?.length ? counted(t.schedule.liveLessonCount, liveCount(lessons)) : null;
}

/** Group names joined with an attached conjunction, as in the WhatsApp text. */
export function studentNames(lesson: { students: readonly { name: string }[] }): string {
  return joinNames(lesson.students.map((s) => s.name), locale);
}

export interface TeacherRow {
  teacher: LessonView['teacher'];
  /** Viewer's day "YYYY-MM-DD" → that day's lessons by start time. */
  days: Map<string, LessonView[]>;
}

/** Week grid rows: one per teacher (by name), lessons bucketed by their day in `tz` (viewer's). */
export function teacherRows(lessons: readonly LessonView[], tz: string): TeacherRow[] {
  const rows = new Map<string, TeacherRow>();
  const sorted = lessons.toSorted((a, b) => a.starts_at.localeCompare(b.starts_at));
  for (const lesson of sorted) {
    const row = rows.get(lesson.teacher.id) ?? { teacher: lesson.teacher, days: new Map() };
    rows.set(lesson.teacher.id, row);
    const day = zonedPartsIn(new Date(lesson.starts_at), tz).date;
    row.days.set(day, [...(row.days.get(day) ?? []), lesson]);
  }
  return [...rows.values()].sort((a, b) => a.teacher.display_name_ar.localeCompare(b.teacher.display_name_ar, 'ar'));
}

/** Lessons on one local day of `tz`, by start time. */
export function lessonsOnDay(
  lessons: readonly LessonView[],
  day: { date: string; tz: string },
): LessonView[] {
  return lessons
    .filter((l) => zonedPartsIn(new Date(l.starts_at), day.tz).date === day.date)
    .toSorted((a, b) => a.starts_at.localeCompare(b.starts_at));
}

/** A zone without an ar.json city keeps its IANA id. */
export function timeInCity(instant: string, tz: string, clock: Clock): string {
  return t.schedule.inCity.replace('{time}', clockOf(new Date(instant), { ...clock, tz })).replace('{city}', tzCity(tz) ?? tz);
}

/** Each student zone whose clock differs from `base` at that instant, once (R-SCH-01). */
export function studentTimes(lesson: Pick<LessonView, 'starts_at' | 'students'>, base: string, clock: Clock): string[] {
  const at = new Date(lesson.starts_at);
  const other = (tz: string) => !sameClockAt(at, { a: tz, b: base });
  const zones = [...new Set(lesson.students.map((s) => s.tz))].filter(other);
  return zones.map((tz) => t.schedule.studentTime.replace('{time}', timeInCity(lesson.starts_at, tz, clock)));
}

/** Always 0 while no confirmation is required (settings.lesson_confirmation_required). */
export function needsConfirmCount(lessons: readonly LessonView[], required: boolean): number {
  return lessons.filter((l) => needsConfirmation(l.status, required)).length;
}

/** Minutes between start and end (the lesson's duration). */
export function durationMin(lesson: Pick<LessonView, 'starts_at' | 'ends_at'>): number {
  return Math.round((Date.parse(lesson.ends_at) - Date.parse(lesson.starts_at)) / 60_000);
}
