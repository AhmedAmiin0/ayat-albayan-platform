import { describe, expect, it } from 'vitest';
import { timesOverlap } from '..';

const SUN = 0;
const MON = 1;
const SAT = 6;
const at = (weekday: number, startTimeLocal: string) => ({ weekday, startTimeLocal });

describe('timesOverlap: a group never meets itself', () => {
  it.each([
    { name: 'on two days', times: [at(SUN, '16:00'), at(MON, '16:00')], min: 60, meets: false },
    { name: 'over midnight', times: [at(SUN, '23:30'), at(MON, '00:00')], min: 60, meets: true },
    { name: 'a minute long', times: [at(SUN, '23:30'), at(MON, '00:15')], min: 46, meets: true },
    { name: 'back to back', times: [at(SUN, '23:30'), at(MON, '00:15')], min: 45, meets: false },
    { name: 'over the week', times: [at(SUN, '00:10'), at(SAT, '23:30')], min: 60, meets: true },
    { name: 'just not', times: [at(SUN, '00:30'), at(SAT, '23:30')], min: 60, meets: false },
    { name: 'a single day', times: [at(SUN, '23:30')], min: 120, meets: false },
    { name: 'unsorted, apart', times: [at(MON, '16:00'), at(SUN, '16:00')], min: 60, meets: false },
    { name: 'days unsorted', times: [at(MON, '00:00'), at(SUN, '23:30')], min: 60, meets: true },
  ])('$name', ({ times, min, meets }) => {
    expect(timesOverlap(times, min)).toBe(meets);
  });
});
