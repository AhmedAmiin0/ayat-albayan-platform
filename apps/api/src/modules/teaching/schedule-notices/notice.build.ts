import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { Notice, NoticeReader, NoticeStudent, NoticeTeacher } from './notice.types';

// A ScheduleChange and what ScheduleNoticesRepo read for it → the Notice to plan. Pure.

/** A lesson as read: its teacher and every student on it (with their guardian). */
export interface NoticeLessonRow {
  id: string;
  starts_at: string;
  /** The regular teacher while somebody else holds this one lesson. */
  stand_in_for?: string | null;
  teacher: NoticeTeacher | null;
  lesson_students: readonly { student: NoticeStudent | null }[];
}

/** A lesson a pause took or a resume brought back: its time and teacher. */
export interface TakenLessonRow {
  id: string;
  starts_at: string;
  /** As NoticeLessonRow; read for a resume only. */
  stand_in_for?: string | null;
  teacher: NoticeTeacher | null;
}

type Of<K extends ScheduleChange['kind']> = Extract<ScheduleChange, { kind: K }>;
type LessonChange = Of<'lesson_rescheduled'> | Of<'lesson_cancelled'>;
interface PausedInput {
  student: NoticeStudent;
  lessons: readonly TakenLessonRow[];
  now: Date;
}
interface ResumedInput {
  student: NoticeStudent;
  /** The lessons back, the first one first. */
  lessons: readonly TakenLessonRow[];
}

export const studentsOf = (row: NoticeLessonRow): NoticeStudent[] =>
  row.lesson_students.flatMap((ls) => (ls.student ? [ls.student] : []));

/**
 * A moved lesson: its subject is the lesson AND its new start, so a second move of the same lesson
 * is a new notice while a retry of the same one is not. A cancel: the lesson alone (it ends once).
 */
export function lessonNotice(change: LessonChange, row: NoticeLessonRow): Notice {
  const at = new Date(row.starts_at);
  const moved = change.kind === 'lesson_rescheduled';
  return {
    key: change.kind,
    subject: moved ? `${row.id}@${at.getTime()}` : row.id,
    lessonId: row.id,
    at,
    ...(moved ? { from: new Date(change.fromStartsAt) } : {}),
    teachers: row.teacher ? [{ teacher: row.teacher, at }] : [],
    students: studentsOf(row),
    familyWhatsApp: change.kind !== 'lesson_rescheduled' || change.familyNotice === true,
    actorId: change.actorId,
    ...(change.audience ? { audience: change.audience } : {}),
  };
}

/** Each distinct teacher with their own earliest lesson among `rows` (sorted by start). */
function firstPerTeacher(rows: readonly TakenLessonRow[]): Required<NoticeReader>[] {
  const seen = new Map<string, Required<NoticeReader>>();
  for (const r of rows) {
    if (!r.teacher || seen.has(r.teacher.id)) continue;
    seen.set(r.teacher.id, { teacher: r.teacher, at: new Date(r.starts_at), lessonId: r.id });
  }
  return [...seen.values()];
}

/**
 * ONE course_paused per pause (never a lesson_cancelled per lesson it took): the family hears the
 * first lesson taken, each teacher their own first one. Only lessons still to come; none → null.
 */
export function pausedNotice(change: Of<'course_paused'>, input: PausedInput): Notice | null {
  const ahead = input.lessons
    .filter((l) => Date.parse(l.starts_at) > input.now.getTime())
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const [first] = ahead;
  if (!first) return null;
  return {
    key: 'course_paused',
    subject: change.pauseId,
    lessonId: null,
    at: new Date(first.starts_at),
    teachers: firstPerTeacher(ahead).map(({ teacher, at }) => ({ teacher, at })),
    students: [input.student],
    familyWhatsApp: true,
    actorId: change.actorId,
  };
}

/**
 * The lessons whose teachers hear of a resume, the next one always. Another teacher's lessons are
 * on the pause's rules whether it took them or not, so theirs count only where somebody stands in:
 * then both teachers of that lesson hear it, for the next one may be neither's own.
 */
function heardOf(lessons: readonly TakenLessonRow[]): TakenLessonRow[] {
  const both = lessons
    .filter((lesson) => lesson.stand_in_for)
    .flatMap((lesson) => [lesson.teacher?.id, lesson.stand_in_for]);
  return lessons.filter((lesson, i) => i === 0 || both.includes(lesson.teacher?.id));
}

/** ONE course_resumed per pause (none booked → null); the family hears the first lesson back. */
export function resumedNotice(change: Of<'course_resumed'>, input: ResumedInput): Notice | null {
  const [first] = input.lessons;
  if (!first) return null;
  return {
    key: 'course_resumed',
    subject: change.pauseId,
    lessonId: first.id,
    at: new Date(first.starts_at),
    teachers: firstPerTeacher(heardOf(input.lessons)),
    students: [input.student],
    familyWhatsApp: true,
    actorId: change.actorId,
  };
}
