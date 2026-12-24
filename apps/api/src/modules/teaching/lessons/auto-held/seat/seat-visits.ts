import { childrenTaught, countsOnPackage, type RoomVisitor } from '@ab/schedule';
import type { ChildrenOf, HeldSeats, RuledLesson, VisitRow } from './seat-visits.types';

const seatsOf = <L extends RuledLesson>(lessons: readonly L[]): L[] =>
  lessons.filter((l) => !countsOnPackage(l.rule));

export const seatIdsOf = (lessons: readonly RuledLesson[]): string[] =>
  seatsOf(lessons).map((l) => l.id);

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
  const taught = seatsOf(lessons).map((l) => [l.id, childrenTaught(cameTo(l))] as const);
  return new Map(taught.filter(([, children]) => children.length > 0));
}

/** The children to mark present: seen in the room, and no report has spoken about them yet. */
export const seenIn = (lesson: ChildrenOf, held: HeldSeats): string[] =>
  lesson.lesson_students
    .filter((ls) => !ls.attendance && held.get(lesson.id)?.includes(ls.student_id))
    .map((ls) => ls.student_id);
