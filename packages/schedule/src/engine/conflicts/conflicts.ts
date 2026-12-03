import type { Conflict } from '../../lessons';
import { expandRow, type TimeRange, type WeeklyRow } from '../free-slots';
import { mergeIntervals, type Interval } from '../intervals';
import type { Occurrence } from '../occurrences';

/** An occupying lesson already booked (status in OCCUPYING_LESSON_STATUSES). */
export interface BusyLesson {
  id: string;
  starts_at: Date;
  ends_at: Date;
}
export type StudentBusyLesson = BusyLesson & { student_id: string };

export interface ConflictInput {
  /** What is about to be booked or moved (ruleOccurrences output, or one moved lesson). */
  proposed: readonly Occurrence[];
  /** The teacher's occupying lessons around the proposed span, minus the lesson being moved. */
  teacherLessons: readonly BusyLesson[];
  /** The students' occupying lessons, one row per (lesson, student_id), minus the moved one. */
  studentLessons: readonly StudentBusyLesson[];
  /** The teacher's weekly grid (teacher_availability) and time off (teacher_time_off, UTC). */
  availability: readonly WeeklyRow[];
  timeOff: readonly TimeRange[];
}

interface Span {
  starts_at: Date;
  ends_at: Date;
}
/** Half-open spans: touching ends do not overlap, nor does an empty span on an edge. */
export const spansOverlap = (a: Span, b: Span): boolean =>
  a.starts_at < b.ends_at && b.starts_at < a.ends_at;

/**
 * Every clash of every proposed occurrence (R-SCH-04, issue B3). Pure; the caller loads the rows.
 * outside_availability = not fully inside one (merged) availability window; time_off / busy =
 * any overlap (touching end-to-start is not a clash). Empty result = free to book.
 */
export function findConflicts(input: ConflictInput): Conflict[] {
  if (input.proposed.length === 0) return [];
  const span: Interval = {
    start: Math.min(...input.proposed.map((p) => p.starts_at.getTime())),
    end: Math.max(...input.proposed.map((p) => p.ends_at.getTime())),
  };
  const windows = mergeIntervals(input.availability.flatMap((row) => expandRow(row, span)));
  return input.proposed.flatMap((p) => conflictsAt(p, input, windows));
}

function conflictsAt(p: Occurrence, input: ConflictInput, windows: Interval[]): Conflict[] {
  const at = { startsAt: p.starts_at.toISOString(), endsAt: p.ends_at.toISOString() };
  const [s, e] = [p.starts_at.getTime(), p.ends_at.getTime()];
  const outside = !windows.some((w) => w.start <= s && e <= w.end);
  const off = input.timeOff.some((t) => spansOverlap(p, { starts_at: t.start, ends_at: t.end }));
  const teacherBusy = input.teacherLessons.filter((l) => spansOverlap(p, l));
  const studentBusy = input.studentLessons.filter((l) => spansOverlap(p, l));
  return [
    ...when(outside, { kind: 'outside_availability', ...at }),
    ...when(off, { kind: 'time_off', ...at }),
    ...teacherBusy.map((l): Conflict => ({ kind: 'teacher_busy', ...at, lessonId: l.id })),
    ...studentBusy.map((l): Conflict => ({
      kind: 'student_busy',
      ...at,
      lessonId: l.id,
      studentId: l.student_id,
    })),
  ];
}

const when = (hit: boolean, c: Conflict): Conflict[] => (hit ? [c] : []);
