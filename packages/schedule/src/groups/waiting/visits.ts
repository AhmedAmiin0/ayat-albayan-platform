import { seatRefusals } from '../seats';
import { turnsOf } from './turn-kind';
import type { Turn, VisitInput, VisitLesson } from './waiting.types';

/**
 * A visit is judged like a seat, but late joining does not close it. The rule for girls is left to
 * turnKind, which may still send the pair to the office.
 */
function fits({ child, mixedUntilAge }: VisitInput, lesson: VisitLesson): boolean {
  const visitor = { ...child, isSeated: false, hasOffer: false };
  const ask = { ...lesson, child: visitor, mixedUntilAge, nextLessonNo: null, mayPair: true };
  return seatRefusals(ask).every((refusal) => refusal === 'join_closed');
}

const byStart = (a: VisitLesson, b: VisitLesson): number =>
  a.startsAt.getTime() - b.startsAt.getTime();

/** The lessons a child may visit for one she missed, soonest first; the seat's visits count. */
export function visitChoices(input: VisitInput): Turn[] {
  if (input.used >= input.most) return [];
  const { ownGroupId, now, isRuleOn } = input;
  const ahead = input.lessons.filter((l) => l.groupId !== ownGroupId && l.startsAt > now);
  return turnsOf(ahead.filter((lesson) => fits(input, lesson)).sort(byStart), isRuleOn);
}
