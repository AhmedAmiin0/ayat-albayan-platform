import type { Attendance, LessonStatus, ReportStatus } from '@ab/catalog';
import {
  countsOnPackage,
  isOpenLesson,
  LESSON_EVENT_TARGET,
  type LessonEvent,
  STATUS_ROUTE_EVENTS,
  timeEditMode,
} from '@ab/schedule';
import { ATTENDANCE_EVENT } from '@ab/shared';

export interface ToldLesson {
  status: LessonStatus;
  rule?: { counted_on?: string } | null;
  lesson_students: readonly {
    student_id: string;
    attendance?: Attendance | null;
    report?: { status: ReportStatus } | null;
  }[];
}
export type MaybeTold = Omit<ToldLesson, 'lesson_students'> & Partial<ToldLesson>;

const waits = (l: MaybeTold): boolean => isOpenLesson(l.status) && countsOnPackage(l.rule);
const isTold = (s: ToldLesson['lesson_students'][number]): boolean =>
  s.report?.status === 'submitted';

/**
 * The children whose own report was sent while the lesson still waits for the others. Only a lesson
 * of several families on a package has them: any other closes with its first report. Nobody writes
 * over such a child; the database holds the same under the lock (lesson_keeps_sent_reports).
 */
export const toldChildren = (l: MaybeTold) =>
  waits(l) ? (l.lesson_students ?? []).filter(isTold) : [];

export const untoldIds = (l: MaybeTold): string[] =>
  (l.lesson_students ?? []).filter((s) => !isTold(s)).map((s) => s.student_id);

/** An open lesson that may still be moved or cancelled as a whole. */
export const isWholeOpen = (l: MaybeTold): boolean =>
  isOpenLesson(l.status) && toldChildren(l).length === 0;

/** Goes into the select of `lessons` whose rows `wholeOpen` reads. */
export const TOLD_MARK = 'lesson_students(student_id, report:lesson_reports(status))' as const;

/** Of the lessons of a rule, those a change of the whole rule still takes along. */
export const wholeOpen = <T extends MaybeTold>(rows: readonly T[]): T[] => rows.filter(isWholeOpen);

/** The weakest first: a lesson follows the strongest thing said of one of its children. */
const WEIGHT: readonly LessonStatus[] = ['excused', 'no_show', 'late', 'completed'];
const stronger = (a: LessonStatus, b: LessonStatus): LessonStatus =>
  WEIGHT.indexOf(a) >= WEIGHT.indexOf(b) ? a : b;

/** The outcome `to` of the others with what the sent reports say, as submit_report does. */
export const settledWith = (to: LessonStatus, lesson: MaybeTold): LessonStatus =>
  toldChildren(lesson)
    .flatMap((s) => (s.attendance ? [LESSON_EVENT_TARGET[ATTENDANCE_EVENT[s.attendance]]] : []))
    .reduce(stronger, to);

/** What an admin may do to the lesson's time; nothing once a child has been told of this lesson. */
export const editModeOf = (lesson: MaybeTold) =>
  toldChildren(lesson).length > 0 ? null : timeEditMode(lesson.status);

const OUTCOMES: ReadonlySet<LessonEvent> = new Set([...STATUS_ROUTE_EVENTS, 'confirm']);

/** Once a child has been told, the others still get an outcome; the lesson is not taken away. */
export const eventFits = (lesson: MaybeTold) => {
  const told = toldChildren(lesson).length > 0;
  return (event: LessonEvent): boolean => !told || OUTCOMES.has(event);
};
