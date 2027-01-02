import type { Attendance, LessonStatus } from '@ab/catalog';
import { countsOnPackage } from '@ab/schedule';
import { type AttendanceKind, attendanceKind } from '@ab/shared';

type Rule = Parameters<typeof countsOnPackage>[0];
interface Child {
  student: { guardian_id: string } | null;
}

const ofOneFamily = (children: readonly Child[]): boolean =>
  new Set(children.map((c) => c.student?.guardian_id)).size <= 1;

/**
 * Nobody on this lesson is spoken for by another child's report: a group course, or a lesson on a
 * package whose students have more than one guardian. SQL twin: public.lesson_of_families.
 */
export const waitsForOwnReport = (
  rule: Rule,
  children: readonly Child[],
): boolean => !countsOnPackage(rule) || !ofOneFamily(children);

interface ToldChild extends Child {
  attendance: Attendance | null;
}

/**
 * For a child without an attendance: the status of this past lesson is the word of somebody else's
 * report. With no report at all a shared lesson on a package closed by itself, for every child.
 */
export function notToldYet(rule: Rule, children: readonly ToldChild[]): boolean {
  if (!countsOnPackage(rule)) return true;
  return !ofOneFamily(children) && children.some((c) => c.attendance);
}

/** A lesson the package pays for, as the office's lists read it. */
interface PastLesson {
  status: LessonStatus;
  everybody: readonly ToldChild[];
}
/** What a lesson's status can say of a child: a cancelled or moved one is so for everybody. */
const OF_A_CHILD: ReadonlySet<AttendanceKind | null> = new Set(['present', 'absent', 'excused']);

/**
 * One child's day in the office's lists: unmarked while the lesson is only the word of another
 * family's report. `read` is the reader's own rule for a status without an attendance.
 */
export function staffKind(
  { status, everybody }: PastLesson,
  attendance: Attendance | null,
  read = attendanceKind,
): AttendanceKind | null {
  const kind = read(status, attendance);
  const isUntold = attendance === null && notToldYet(null, everybody);
  return isUntold && OF_A_CHILD.has(kind) ? 'unmarked' : kind;
}

/** What `comesBack` reads of everybody on a lesson. */
export const EVERYBODY = 'student_id, attendance, student:students(guardian_id)' as const;
interface HeldLesson {
  status: LessonStatus;
  rule?: Rule;
  children: readonly (Child & { student_id: string; attendance?: Attendance | null })[];
}

/**
 * The report of another family's child closed this lesson while it was running, and this child's is
 * still to come: after a lost connection the child may enter the room again.
 */
export function comesBack({ status, rule, children }: HeldLesson, studentId: string): boolean {
  const own = children.find((c) => c.student_id === studentId);
  const shared = countsOnPackage(rule) && waitsForOwnReport(rule, children);
  return status === 'completed' && shared && own !== undefined && !own.attendance;
}
