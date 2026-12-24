import type { TurnsInput, WaitingChild } from '../waiting';

const FIRST_DAY = Date.parse('2026-12-01T09:00:00Z');

/** A child on the waiting list who asked `minutes` after the first one. */
export const aWaitingChild = (
  id: string,
  minutes: number,
  over: Partial<WaitingChild> = {},
): WaitingChild => ({
  id,
  askedAt: new Date(FIRST_DAY + minutes * 60_000),
  suitsTeacher: true,
  ...over,
});

/** One free place, the rule for girls on, nobody passed over. */
export const aTurnsInput = (over: Partial<TurnsInput>): TurnsInput => ({
  waiting: [],
  free: 1,
  passedOver: new Set(),
  isRuleOn: true,
  ...over,
});
