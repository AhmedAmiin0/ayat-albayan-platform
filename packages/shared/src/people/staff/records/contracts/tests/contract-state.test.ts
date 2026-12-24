import { describe, expect, it } from 'vitest';
import { contractState, currentContract } from '../contract-state';

const clock = { now: new Date('2026-12-22T09:00:00Z'), tz: 'Asia/Riyadh' };
const contract = (from_day: string, until_day: string | null = null) => ({ from_day, until_day });

describe('contractState (docs/81 §6)', () => {
  it.each([
    ['an open one', contract('2026-01-04'), { state: 'valid', days_left: null }],
    ['one that starts today', contract('2026-12-22'), { state: 'valid', days_left: null }],
    ['one that starts tomorrow', contract('2026-12-23'), { state: 'upcoming', days_left: null }],
    [
      'a later one with a last day',
      contract('2027-01-04', '2028-01-03'),
      { state: 'upcoming', days_left: 377 },
    ],
    [
      'one inside the reminder days',
      contract('2026-01-04', '2027-01-03'),
      { state: 'ending', days_left: 12 },
    ],
    ['one that ended', contract('2025-01-04', '2026-01-03'), { state: 'ended', days_left: -353 }],
  ])('%s', (_label, given, expected) => {
    expect(contractState(given, [60, 30], clock)).toEqual(expected);
  });

  it("ends by the academy's day, not by UTC's", () => {
    const night = { ...clock, now: new Date('2026-12-22T21:30:00Z') };
    expect(contractState(contract('2026-01-04', '2026-12-22'), [], night).state).toBe('ended');
    expect(contractState(contract('2026-12-23'), [], night).state).toBe('valid');
  });
});

describe('currentContract: the one that holds today', () => {
  const past = contract('2025-01-04', '2026-01-03');
  const now = contract('2026-01-04', '2027-01-03');
  const next = contract('2027-01-04');

  it('is neither the past nor the next one', () => {
    expect(currentContract([next, past, now], clock)).toBe(now);
  });

  it('is nobody between two contracts', () => {
    expect(currentContract([past, next], clock)).toBeNull();
    expect(currentContract([], clock)).toBeNull();
  });
});
