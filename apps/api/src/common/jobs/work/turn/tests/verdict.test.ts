import { describe, expect, it } from 'vitest';
import {
  GIVE_UP_TRIES,
  giveUpFailed,
  restMs,
  startsTooLate,
  verdictOf,
} from '@/common/jobs/work/turn/verdict';
import type { VerdictFacts } from '@/common/jobs/work/turn/turn.types';

const NOW = new Date('2026-12-24T12:00:00Z');
const HOUR = 3_600_000;
const PAUSES = [10_000, 60_000] as const;

const facts = (item: Partial<VerdictFacts['item']> = {}): VerdictFacts => ({
  item: { tries: 1, waits: 0, first_due_at: NOW.toISOString(), ...item },
  pausesMs: PAUSES,
  restMs: 30_000,
  now: NOW,
  random: () => 0.5,
});
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('verdictOf: what a try leads to', () => {
  it.each([
    { state: 'done' } as const,
    { state: 'planned', wait_ms: 600_000 } as const,
    { state: 'returned' } as const,
  ])('$state is stored as it is', (outcome) => {
    expect(verdictOf(outcome, facts({ tries: 3, waits: 49 }))).toEqual(outcome);
  });

  it('a taker that says failed is given up at once', () => {
    expect(verdictOf({ state: 'failed', code: 'gone' }, facts())).toEqual({
      state: 'give_up',
      code: 'gone',
    });
  });

  it.each([
    [1, 10_000],
    [2, 60_000],
  ])('thrown on try %i: another one after %i ms', (tries, wait_ms) => {
    expect(verdictOf({ state: 'threw', code: 'threw' }, facts({ tries }))).toEqual({
      state: 'retry',
      code: 'threw',
      wait_ms,
    });
  });

  it.each([3, 4])('thrown on try %i of 3: given up', (tries) => {
    expect(verdictOf({ state: 'threw', code: 'too_long' }, facts({ tries }))).toEqual({
      state: 'give_up',
      code: 'too_long',
    });
  });

  it('a pause is half to one and a half of its length, so a burst spreads out', () => {
    const wait = (random: number) =>
      verdictOf({ state: 'threw', code: 'threw' }, { ...facts(), random: () => random });
    expect(wait(0)).toMatchObject({ wait_ms: 5_000 });
    expect(wait(0.999)).toMatchObject({ wait_ms: 14_990 });
  });

  it('later waits as long as the lane rests', () => {
    expect(verdictOf({ state: 'later', code: 'busy' }, { ...facts(), restMs: 60_000 })).toEqual({
      state: 'later',
      code: 'busy',
      wait_ms: 60_000,
    });
  });

  it.each([
    ['the 49th round still waits', { waits: 48 }, 'later'],
    ['the 50th round ends it', { waits: 49 }, 'give_up'],
    ['just under a day still waits', { waits: 1, first_due_at: ago(24 * HOUR - 1) }, 'later'],
    ['a whole day ends it', { waits: 1, first_due_at: ago(24 * HOUR) }, 'give_up'],
    ['the first refusal never does, however old it is', { first_due_at: ago(72 * HOUR) }, 'later'],
  ])('later: %s', (_name, item, state) => {
    expect(verdictOf({ state: 'later', code: 'busy' }, facts(item))).toMatchObject({ state });
  });
});

describe('startsTooLate: the process died in every try', () => {
  it.each([
    [1, false],
    [3, false],
    [4, true],
  ])('start %i of 3 tries: %s', (tries, late) => {
    expect(startsTooLate({ tries }, PAUSES)).toBe(late);
  });
});

describe('giveUpFailed: the taker could not mark the thing as failed', () => {
  const last = PAUSES.length + 1 + GIVE_UP_TRIES;

  it('asks again later, with the same code', () => {
    expect(giveUpFailed('threw', facts({ tries: last - 1 }))).toEqual({
      state: 'retry',
      code: 'threw',
      wait_ms: 60_000,
    });
  });

  it('ends as failed after the last of its own tries, so no item stays for ever', () => {
    expect(giveUpFailed('threw', facts({ tries: last }))).toEqual({
      state: 'failed',
      code: 'threw',
    });
  });

  it('a kind without pauses waits a minute', () => {
    expect(giveUpFailed('threw', { ...facts(), pausesMs: [] })).toMatchObject({
      wait_ms: 60_000,
    });
  });
});

describe('restMs: how long a lane rests after refusals in a row', () => {
  it.each([
    [1, 30_000],
    [2, 60_000],
    [3, 120_000],
    [4, 240_000],
    [5, 300_000],
    [50, 300_000],
  ])('refusal %i: %i ms', (refusals, ms) => {
    expect(restMs(refusals)).toBe(ms);
  });
});
