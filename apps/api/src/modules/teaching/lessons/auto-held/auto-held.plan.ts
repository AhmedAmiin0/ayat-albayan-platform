import type { Attendance, LessonStatus, ReportStatus, SubscriptionStatus } from '@ab/catalog';
import { countsOnPackage, isAutoHeldDue, startOfLocalDay } from '@ab/schedule';
import type { HeldSeats } from './seat';

// Which open lessons the auto-held job closes: isAutoHeldDue on each, with every
// student's CURRENT package start (the latest one, not cancelled, that has started by now): a
// lesson
// left open on an earlier package is never closed onto the balance now. A lesson of a group course
// has no package behind it: it closes when it was held in its room.

export interface OpenEndedLesson {
  id: string;
  status: LessonStatus;
  ends_at: string;
  /** R-SCH-11: a reminder made before this edit was about the old time. */
  time_edited_at?: string | null;
  /** What the lesson counts on; no rule = the package. */
  rule?: { counted_on: string } | null;
  keptInLeave?: boolean;
  lesson_students: {
    student_id: string;
    /** false: a free place (R-SCH-13), no package of theirs decides. */
    counted: boolean;
    student: { tz: string } | null;
    attendance?: Attendance | null;
    /** The child's own report, when it was begun. */
    report?: { status: ReportStatus } | null;
  }[];
}

export interface PackageRow {
  student_id: string;
  starts_on: string;
  status: SubscriptionStatus;
  /** 'stopped' (course stopped, money kept: still on the balance) or 'unused' (a mistake). */
  cancel_kind: string | null;
}

interface Who {
  studentId: string;
  tz: string;
  at: Date;
}

/** Never reached: a lesson of a student whose current package was stopped is never held. */
const NEVER = new Date(8.64e15);

/** On the balance as migration 991 reads it: not cancelled, or cancelled as a stopped course. */
const onBalance = (r: PackageRow): boolean => r.status !== 'cancelled' || r.cancel_kind === 'stopped';

const startOf = (r: PackageRow, tz: string): Date =>
  r.status === 'cancelled' ? NEVER : startOfLocalDay(r.starts_on, tz);

/**
 * When the student's current package (the latest started by `at`) began; null = none (a trial).
 * A stopped course (its capacity frozen at the stop): NEVER, so nothing is closed onto it.
 */
export function currentPackageStart(rows: readonly PackageRow[], who: Who): Date | null {
  const current = rows
    .filter((r) => r.student_id === who.studentId && onBalance(r))
    .filter((r) => startOfLocalDay(r.starts_on, who.tz).getTime() <= who.at.getTime())
    .sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0];
  return current ? startOf(current, who.tz) : null;
}

interface DueInput {
  lessons: readonly OpenEndedLesson[];
  packages: readonly PackageRow[];
  heldSeats: HeldSeats;
  now: Date;
  /** settings.lesson_outcome_grace_minutes in ms (default AUTO_HELD_GRACE_MS). */
  graceMs?: number;
}

const countedOf = (lesson: OpenEndedLesson) => lesson.lesson_students.filter((ls) => ls.counted);

/** On a shared lesson a student whose package was stopped never holds up the other's. */
function packageStartsOf(lesson: OpenEndedLesson, { packages, now }: DueInput): (Date | null)[] {
  const starts = countedOf(lesson).map((ls) =>
    currentPackageStart(packages, {
      studentId: ls.student_id,
      tz: ls.student?.tz ?? 'UTC',
      at: now,
    }),
  );
  const running = starts.filter((start) => start !== NEVER);
  return running.length > 0 ? running : starts;
}

const isDue = (lesson: OpenEndedLesson, input: DueInput): boolean => {
  const { status, ends_at, keptInLeave } = lesson;
  const packageStarts = countsOnPackage(lesson.rule) ? packageStartsOf(lesson, input) : [];
  return isAutoHeldDue({ status, ends_at, packageStarts, keptInLeave }, input.now, input.graceMs);
};

/** The lessons to hold now, in the order read. */
export function dueLessons(input: DueInput): OpenEndedLesson[] {
  return input.lessons
    .filter((l) => countsOnPackage(l.rule) || input.heldSeats.has(l.id))
    .filter((l) => isDue(l, input));
}

/** Every student whose package decides about one of the lessons, each once. */
export const packageStudentIds = (lessons: readonly OpenEndedLesson[]): string[] => [
  ...new Set(
    lessons
      .filter((l) => countsOnPackage(l.rule))
      .flatMap((l) => countedOf(l).map((ls) => ls.student_id)),
  ),
];
