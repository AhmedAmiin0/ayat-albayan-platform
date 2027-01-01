import { countsOnPackage, joinRoleSchema, type RoomVisitor, tookPlace } from '@ab/schedule';
import type { HeldSeats, RuledLesson, VisitRow } from './seat-visits.types';

export const seatIdsOf = (lessons: readonly RuledLesson[]): string[] =>
  lessons.filter((l) => !countsOnPackage(l.rule)).map((l) => l.id);

/** A role this build does not know is neither the teacher nor a child: nobody. */
const visitorOf = ({ role, link }: VisitRow): RoomVisitor[] => {
  const known = joinRoleSchema.safeParse(role);
  const studentId = link?.student_id ?? link?.sent_for_student_id ?? null;
  return known.success ? [{ role: known.data, studentId }] : [];
};

/** The room keeps its rows when a lesson is moved: a visit over before the move was not to it. */
const isOfThisTime = (visit: VisitRow, { time_edited_at: moved }: RuledLesson): boolean =>
  !moved || visit.left_at === null || Date.parse(visit.left_at) >= Date.parse(moved);

/** The group lessons that took place in their rooms: only a stamped entry proves it. */
export function heldSeats(
  lessons: readonly RuledLesson[],
  visits: readonly VisitRow[],
): HeldSeats {
  const entered = visits.filter((v) => v.entered_at !== null);
  const cameTo = (l: RuledLesson): RoomVisitor[] =>
    entered.filter((v) => v.lesson_id === l.id && isOfThisTime(v, l)).flatMap(visitorOf);
  return new Set(seatIdsOf(lessons.filter((l) => tookPlace(cameTo(l)))));
}

/** The lessons, of any kind, whose room let somebody in, stamped or not: a stamp can be lost. */
export const visitedLessons = (
  lessons: readonly RuledLesson[],
  visits: readonly VisitRow[],
): ReadonlySet<string> =>
  new Set(
    lessons
      .filter((l) => visits.some((v) => v.lesson_id === l.id && isOfThisTime(v, l)))
      .map((l) => l.id),
  );
