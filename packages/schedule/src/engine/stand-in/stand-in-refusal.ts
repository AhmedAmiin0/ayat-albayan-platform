import { isRegularTeacher } from './regular-teacher';
import type { StandInError } from './stand-in-refusal.schemas';
import type { StandInPick } from './stand-in.types';

type Refusal = (pick: StandInPick, now: Date) => boolean;

/** The academy's rule for girls, as a pick by hand reads it; proposals ask mayTeach instead. */
const isManForGirl: Refusal = ({ teacher, lesson }) =>
  teacher.gender === 'male' && lesson.students.some((student) => student.gender === 'female');

const isManForUnsaid: Refusal = ({ teacher, lesson }) =>
  teacher.gender === 'male' && lesson.students.some((student) => student.gender === null);

/** A test account holds no real lesson, so a real student may not wait for one. */
const isTestForReal: Refusal = ({ teacher, lesson }) =>
  teacher.is_test && !lesson.students.every((student) => student.is_test);

/** A lesson may always go back to its regular teacher, whose students these already are. */
const unlessRegular =
  (refusal: Refusal): Refusal =>
  (pick, now) =>
    !isRegularTeacher(pick.teacher, pick.lesson) && refusal(pick, now);

const REFUSALS: readonly (readonly [StandInError, Refusal])[] = [
  ['lesson_started', ({ lesson }, now) => lesson.starts_at <= now],
  ['proposal_pending', ({ lesson }) => lesson.has_open_request],
  ['teacher_not_active', ({ teacher }) => teacher.status !== 'active'],
  ['test_account', unlessRegular(isTestForReal)],
  ['gender_missing', unlessRegular(isManForUnsaid)],
  ['gender_rule', unlessRegular(isManForGirl)],
];

/**
 * The first reason to refuse a stand-in picked by hand, or null (docs/81 §5.6). Clashes, days off
 * and working hours are the reschedule route's own checks.
 */
export const standInRefusal = (pick: StandInPick, now: Date): StandInError | null =>
  REFUSALS.find(([, refuses]) => refuses(pick, now))?.[0] ?? null;
