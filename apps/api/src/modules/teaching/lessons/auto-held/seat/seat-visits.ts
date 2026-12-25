import { countsOnPackage, type RoomVisitor, tookPlace } from '@ab/schedule';
import type { HeldSeats, RuledLesson, VisitRow } from './seat-visits.types';

export const seatIdsOf = (lessons: readonly RuledLesson[]): string[] =>
  lessons.filter((l) => !countsOnPackage(l.rule)).map((l) => l.id);

const visitorOf = ({ role, link }: VisitRow): RoomVisitor => ({
  role,
  studentId: link?.student_id ?? link?.sent_for_student_id ?? null,
});

/** The room keeps its rows when a lesson is moved: a visit over before the move was not to it. */
const isOfThisTime = (visit: VisitRow, { time_edited_at: moved }: RuledLesson): boolean =>
  !moved || visit.left_at === null || Date.parse(visit.left_at) >= Date.parse(moved);

/** The group lessons that took place in their rooms. */
export function heldSeats(
  lessons: readonly RuledLesson[],
  visits: readonly VisitRow[],
): HeldSeats {
  const cameTo = (l: RuledLesson): RoomVisitor[] =>
    visits.filter((v) => v.lesson_id === l.id && isOfThisTime(v, l)).map(visitorOf);
  return new Set(seatIdsOf(lessons.filter((l) => tookPlace(cameTo(l)))));
}
