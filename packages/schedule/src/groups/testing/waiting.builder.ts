import type { TurnsInput, WaitingChild } from '../waiting';
import { aSeatAsk, WOMAN } from './seat-ask.builder';

const FIRST_DAY = Date.parse('2026-12-01T09:00:00Z');

/** A girl of 8 on the waiting list who asked `minutes` after the first one. */
export const aWaitingChild = (
  id: string,
  minutes: number,
  over: Partial<WaitingChild> = {},
): WaitingChild => ({
  id,
  askedAt: new Date(FIRST_DAY + minutes * 60_000),
  gender: 'female',
  age: 8,
  isStudentBusy: false,
  ...over,
});

/** One free place in a girls' group (7 to 9) with a woman; the rule for girls is on. */
export const aTurnsInput = (over: Partial<TurnsInput>): TurnsInput => ({
  waiting: [],
  places: [new Set()],
  group: aSeatAsk().build().group,
  teacher: WOMAN,
  nextLessonNo: 1,
  isRuleOn: true,
  mixedUntilAge: 0,
  ...over,
});
