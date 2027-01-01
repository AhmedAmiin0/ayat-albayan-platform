import { freePlaces } from './places';
import { GROUP_TAKES, SEAT_REFUSALS, type SeatRefusal } from './seats.schemas';
import type { SeatAsk, SeatChild, SeatGroup } from './seats.types';

/**
 * Boys and girls together: a question of the age alone, whatever the rule for girls says. An open
 * or unknown age is never young enough.
 */
export const mayMixAtAge = (age: number | null, mixedUntilAge: number): boolean =>
  mixedUntilAge > 0 && age !== null && age <= mixedUntilAge;

/** Judged by the oldest age of the group too: the academy may have lowered the age since. */
function sitsTogether({ group, child, mixedUntilAge }: SeatAsk): boolean {
  if (child.gender === null) return true;
  const ages = group.gender === 'mixed' ? [group.ageTo, child.age] : [];
  const isYoungEnough = ages.every((age) => mayMixAtAge(age, mixedUntilAge));
  return isYoungEnough && GROUP_TAKES[group.gender].includes(child.gender);
}

/** An unknown age is inside only where every age is. */
function isInsideAges({ ageFrom, ageTo }: SeatGroup, { age }: SeatChild): boolean {
  if (age === null) return ageFrom === null && ageTo === null;
  return (ageFrom ?? age) <= age && age <= (ageTo ?? age);
}

/** The place offered to the child is hers, so it does not stand in her way. */
function hasPlace({ places }: SeatGroup, { hasOffer }: SeatChild): boolean {
  const own = hasOffer ? 1 : 0;
  return freePlaces({ ...places, kept: Math.max(0, places.kept - own) }) > 0;
}

const isTooLate = ({ group, nextLessonNo, isNewcomer }: SeatAsk): boolean =>
  nextLessonNo === null || (isNewcomer && nextLessonNo > group.joinUntil);

const REFUSES: Record<SeatRefusal, (ask: SeatAsk) => boolean> = {
  already_seated: ({ child }) => child.isSeated,
  gender_missing: ({ child }) => child.gender === null,
  group_not_mixed: (ask) => !sitsTogether(ask),
  gender_rule: ({ mayPair }) => !mayPair,
  age_outside: ({ group, child }) => !isInsideAges(group, child),
  join_closed: isTooLate,
  teacher_not_approved: ({ isTeacherApproved }) => !isTeacherApproved,
  student_busy: ({ isStudentBusy }) => isStudentBusy,
  group_full: ({ group, child }) => !hasPlace(group, child),
};

/** Every reason against the seat, the one to say first; empty = the child may have it. */
export const seatRefusals = (ask: SeatAsk): SeatRefusal[] =>
  SEAT_REFUSALS.filter((refusal) => REFUSES[refusal](ask));

const WITH_REASON: ReadonlySet<SeatRefusal> = new Set<SeatRefusal>(['age_outside']);

/** The office may still open the seat when it writes a reason. */
export const isAllowedWithReason = (refusals: readonly SeatRefusal[]): boolean =>
  refusals.length > 0 && refusals.every((refusal) => WITH_REASON.has(refusal));
