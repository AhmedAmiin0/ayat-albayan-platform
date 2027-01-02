import type { CourseCardView } from '@ab/shared';
import type { StudentStatus } from '@ab/catalog';
import { apiErrorCode, type Call } from '../../../core/http';
import { courseActionsKey } from '../course-actions';

// Course card query key, paths and parsers (rule 12) for web and mobile; the card's own calls are
// in course-card-api.

/** The card's query key: under the course actions' (every action's re-read refreshes it). */
export const courseCardKey = (studentId: string): readonly ['course-actions', string, 'card'] => [
  ...courseActionsKey(studentId),
  'card',
];

const MINUTE_MS = 60_000;

/** GET /lessons over the minute a lesson starts (lessons.read). */
const lessonAtPath = (startsAt: string): string => {
  const start = Date.parse(startsAt);
  const from = encodeURIComponent(new Date(start).toISOString());
  const to = encodeURIComponent(new Date(start + MINUTE_MS).toISOString());
  return `/lessons?from=${from}&to=${to}`;
};

/**
 * The admin's full view of one lesson (a card's upcoming one, a reply's): GET /lessons over the
 * minute it starts, picked by id; null = moved or cancelled meanwhile.
 */
export async function readLessonAt<L extends { id: string }>(
  call: Call,
  lesson: { id: string; startsAt: string },
): Promise<L | null> {
  const rows = await call<readonly L[]>({ path: lessonAtPath(lesson.startsAt) });
  return rows.find((l) => l.id === lesson.id) ?? null;
}

/** Extending is offered only when package lessons are left without a date. */
export const extendOffered = (card: CourseCardView | undefined): boolean =>
  (card?.course?.unbooked ?? 0) > 0;

/** The student is on booked lessons, their own course's or another student's. */
export const hasCardLessons = (card: CourseCardView | undefined): boolean =>
  Boolean(card?.course ?? card?.shared);

/** The lessons without a date: fewer than are left for a student on a shared course. */
const toBook = ({ shared, package: pkg }: CourseCardView): number =>
  Math.min(pkg?.left ?? 0, shared?.toBook ?? Number.POSITIVE_INFINITY);

/** An active package with lessons to book and no course: its days can be booked now (docs/75). */
export const courseAwaited = (card: CourseCardView | undefined): boolean =>
  card?.course === null && card.package?.status === 'active' && toBook(card) > 0;

/** Paused opens the pause sheet, stopped opens cancellation; other statuses are set at once. */
export type StatusRoute = 'pause' | 'stop' | 'set';
const STATUS_ROUTES: Partial<Record<StudentStatus, StatusRoute>> = {
  paused: 'pause',
  churned: 'stop',
};
export const statusRoute = (status: StudentStatus): StatusRoute => STATUS_ROUTES[status] ?? 'set';

const EXTEND_CODES = [
  'already_cancelled',
  'course_not_found',
  'course_paused',
  'gender_rule',
  'not_your_student',
  'subscription_not_found',
] as const;
export type CourseExtendErrorCode = (typeof EXTEND_CODES)[number] | 'generic';

export function courseExtendErrorCode(error: unknown): CourseExtendErrorCode {
  const code = apiErrorCode(error);
  return EXTEND_CODES.find((c) => c === code) ?? 'generic';
}
