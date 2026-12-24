import { describe, expect, it } from 'vitest';
import { lastDayState } from '../last-day';

const RIYADH = 'Asia/Riyadh';
const at = (now: string, tz = RIYADH) => ({ now: new Date(now), tz });

describe('lastDayState: how long a paper or contract still runs (docs/81 §6)', () => {
  const noon = at('2026-12-22T09:00:00Z');

  it.each([
    ['without a last day', null, { state: 'valid', days_left: null }],
    ['longer than every reminder', '2027-02-21', { state: 'valid', days_left: 61 }],
    ['on the day of the first reminder', '2027-02-20', { state: 'ending', days_left: 60 }],
    ['between two reminders', '2027-01-03', { state: 'ending', days_left: 12 }],
    ['on its last day', '2026-12-22', { state: 'ending', days_left: 0 }],
    ['the day after it', '2026-12-21', { state: 'ended', days_left: -1 }],
  ] as const)('%s', (_label, day, expected) => {
    expect(lastDayState(day, [60, 30], noon)).toEqual(expected);
  });

  it('takes the reminders in any order', () => {
    expect(lastDayState('2027-02-20', [30, 60], noon).state).toBe('ending');
  });

  it('without reminders says nothing before the last day itself', () => {
    expect(lastDayState('2026-12-23', [], noon)).toEqual({ state: 'valid', days_left: 1 });
    expect(lastDayState('2026-12-22', [], noon)).toEqual({ state: 'ending', days_left: 0 });
    expect(lastDayState('2026-12-21', [], noon).state).toBe('ended');
  });

  it("the academy's day decides: already tomorrow in Riyadh while UTC is on the last day", () => {
    const lateEvening = '2026-12-22T21:30:00Z';
    expect(lastDayState('2026-12-22', [30], at(lateEvening)).state).toBe('ended');
    expect(lastDayState('2026-12-22', [30], at(lateEvening, 'UTC')).state).toBe('ending');
  });
});
