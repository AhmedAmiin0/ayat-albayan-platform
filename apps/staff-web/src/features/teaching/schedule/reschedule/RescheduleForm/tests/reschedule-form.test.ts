import { describe, expect, it } from 'vitest';
import { lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  currentDays,
  dayChoice,
  seriesAllowed,
  showsDays,
} from '@/features/teaching/schedule/reschedule/RescheduleForm/reschedule-form';

const RIYADH = 'Asia/Riyadh';
const L = { ...lesson({ students: [{ ...SUHAILA, tz: RIYADH }] }), rule_byday: [0, 3] };
const MONDAY = '2026-10-05T15:00:00.000Z';

describe('currentDays', () => {
  it('is empty before a slot is picked', () => {
    expect(currentDays(L, null, null)).toEqual([]);
  });

  it('shifts the old rule days to the picked slot while untouched', () => {
    expect(currentDays(L, MONDAY, null)).toEqual([1, 4]);
  });

  it('keeps the days the admin picked', () => {
    expect(currentDays(L, MONDAY, [2])).toEqual([2]);
  });
});

describe('dayChoice', () => {
  it('fixes the slot weekday and always includes it once', () => {
    expect(dayChoice(MONDAY, RIYADH, [1, 4])).toEqual({ fixed: 1, value: [1, 4] });
    expect(dayChoice(MONDAY, RIYADH, [3])).toEqual({ fixed: 1, value: [1, 3] });
  });
});

describe('seriesAllowed', () => {
  it('allows a series move only for a rule lesson that is not a make-up', () => {
    expect(seriesAllowed(L)).toBe(true);
    expect(seriesAllowed({ ...L, rule_id: null })).toBe(false);
    expect(seriesAllowed({ ...L, makeup: true })).toBe(false);
  });
});

describe('showsDays', () => {
  it('shows the day picker only for a series move with a slot', () => {
    expect(showsDays('rule', MONDAY)).toBe(true);
    expect(showsDays('rule', null)).toBe(false);
    expect(showsDays('one', MONDAY)).toBe(false);
  });
});
