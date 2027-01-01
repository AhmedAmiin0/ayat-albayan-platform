import { refusalsToFit } from './fits';
import { handOut } from './hand-out';
import { turnKind } from './turn-kind';
import type { Turn, TurnsInput, WaitingChild } from './waiting.types';

/** The order of asking; the id settles two of the same instant. */
const byAsking = (a: WaitingChild, b: WaitingChild): number =>
  a.askedAt.getTime() - b.askedAt.getTime() || a.id.localeCompare(b.id);

/** The turn this child would have; null when it may not sit here. */
function turnOf(input: TurnsInput, child: WaitingChild): Turn | null {
  const { group, teacher, nextLessonNo, mixedUntilAge, isRuleOn } = input;
  const ask = { group, teacher, nextLessonNo, mixedUntilAge, child, isNewcomer: true };
  const refusals = refusalsToFit({ ...ask, isStudentBusy: child.isStudentBusy });
  const kind = turnKind({ teacher: teacher.gender, child: child.gender, isRuleOn });
  const isRefused = refusals.some((refusal) => refusal !== 'group_full');
  return isRefused || kind === null ? null : { id: child.id, kind };
}

/**
 * Who gets the free places: the waiting list of a group, and the first offers of its next one.
 * A turn takes its place, also while the office is still asked.
 */
export function nextTurns(input: TurnsInput): Turn[] {
  const turns = [...input.waiting].sort(byAsking).flatMap((child) => turnOf(input, child) ?? []);
  const served = handOut(
    turns.map((turn) => turn.id),
    input.places,
  );
  return turns.filter((turn) => served.has(turn.id));
}
