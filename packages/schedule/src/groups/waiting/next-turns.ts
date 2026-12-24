import { turnsOf } from './turn-kind';
import type { Turn, TurnsInput, WaitingChild } from './waiting.types';

/** The order of asking; the id settles two of the same instant. */
const byAsking = (a: WaitingChild, b: WaitingChild): number =>
  a.askedAt.getTime() - b.askedAt.getTime() || a.id.localeCompare(b.id);

/**
 * Who gets the free places: the waiting list of a group, and the first offers of its next one.
 * A turn takes its place, also while the office is still asked.
 */
export function nextTurns({ waiting, free, passedOver, isRuleOn }: TurnsInput): Turn[] {
  const inOrder = waiting.filter((child) => !passedOver.has(child.id)).sort(byAsking);
  return turnsOf(inOrder, isRuleOn).slice(0, Math.max(0, free));
}
