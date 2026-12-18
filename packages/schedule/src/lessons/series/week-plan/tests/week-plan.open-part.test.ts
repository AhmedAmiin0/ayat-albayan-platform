import { describe, expect, it } from 'vitest';
import { openPart, type DayPick, type OpenPartInput, type WeekTimeInput } from '..';

const SUN = 0;
const TUE = 2;
const SAT = 6;
const busy = (time: string): WeekTimeInput => ({
  time,
  busy: [{ date: '2026-12-20', kinds: ['teacher_busy'] }],
});
const free = (time: string): WeekTimeInput => ({ time, busy: [] });
const input = (over: Partial<OpenPartInput>): OpenPartInput => ({
  usual: null,
  days: [],
  weekday: SUN,
  times: [],
  ...over,
});
const day = (weekday: number, time: string | null): DayPick => ({ weekday, time });

describe('openPart: the one part of the day open by default (docs/75 call 3)', () => {
  it("the shown day's own picked time comes first", () => {
    const days = [day(SAT, '20:00'), day(SUN, '09:00')];
    expect(openPart(input({ days, usual: '13:00', times: [free('22:00')] }))).toBe('morning');
  });

  it("then the course's usual time on a change or renewal", () => {
    const days = [day(SAT, '20:00'), day(SUN, null)];
    expect(openPart(input({ days, usual: '13:00' }))).toBe('afternoon');
    expect(openPart(input({ days: [day(TUE, '09:00')], usual: '23:00' }))).toBe('night');
  });

  it("then the first picked day's time, in the academy week order", () => {
    const days = [day(SAT, null), day(SUN, null), day(TUE, '18:30')];
    expect(openPart(input({ days, weekday: SUN }))).toBe('evening');
    const both = [day(SAT, '06:00'), day(TUE, '18:30')];
    expect(openPart(input({ days: both, weekday: SUN }))).toBe('morning');
  });

  it('then the first part, in day order, that has a free time', () => {
    const times = [free('23:00'), busy('06:00'), free('13:00'), free('18:00')];
    expect(openPart(input({ times }))).toBe('afternoon');
    expect(openPart(input({ times: [busy('09:00'), free('22:30')] }))).toBe('night');
  });

  it('else morning', () => {
    expect(openPart(input({ times: [busy('13:00'), busy('22:00')] }))).toBe('morning');
    expect(openPart(input({}))).toBe('morning');
  });
});
