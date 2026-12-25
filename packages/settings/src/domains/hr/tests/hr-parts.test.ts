import { describe, expect, it } from 'vitest';
import { SETTING_DEFAULTS } from '../../../registry';
import {
  HR_PART_MASTERED,
  HR_PARTS,
  HR_SWITCH_KEYS,
  hrAnyPartOn,
  hrPartBuilt,
  hrPartOn,
  type HrPart,
  type HrSwitches,
} from '../index';

const allOn: HrSwitches = {
  hr_enabled: true,
  hr_leave_lessons_enabled: true,
  hr_staff_file_enabled: true,
  hr_leave_requests_enabled: true,
  hr_adjustments_enabled: true,
  hr_pay_run_enabled: true,
};
const live = (over: Partial<HrSwitches>): HrPart[] =>
  HR_PARTS.filter((part) => hrPartOn({ ...allOn, ...over }, part));

describe('hrPartOn (docs/81-hr.md §1)', () => {
  it('is off for every part by default', () => {
    expect(HR_PARTS.filter((part) => hrPartOn(SETTING_DEFAULTS, part))).toEqual([]);
  });

  it('is on for every part when every switch is on', () => {
    expect(live({})).toEqual([...HR_PARTS]);
  });

  it('knows which parts exist', () => {
    expect(HR_PARTS.filter(hrPartBuilt)).toEqual(['leave_lessons', 'staff_file']);
  });

  it('leaves the two base parts live while the module is off, and only them', () => {
    expect(live({ hr_enabled: false })).toEqual(['leave_lessons', 'adjustments']);
    expect(HR_PARTS.filter((part) => !HR_PART_MASTERED[part])).toEqual([
      'leave_lessons',
      'adjustments',
    ]);
  });

  it('is off for the two parts built on the staff file while that file is off', () => {
    expect(live({ hr_staff_file_enabled: false })).toEqual(['leave_lessons', 'adjustments']);
  });

  it.each([
    ['leave_lessons', 'hr_leave_lessons_enabled'],
    ['leave_requests', 'hr_leave_requests_enabled'],
    ['adjustments', 'hr_adjustments_enabled'],
    ['pay_run', 'hr_pay_run_enabled'],
  ] as const)('%s follows its own switch and changes no other part', (part, key) => {
    expect(live({ [key]: false })).toEqual(HR_PARTS.filter((p) => p !== part));
  });

  it('needs the own switch: the module alone turns nothing on', () => {
    const off = Object.fromEntries(HR_SWITCH_KEYS.map((key) => [key, false]));
    expect(live({ ...off, hr_enabled: true })).toEqual([]);
    expect(hrAnyPartOn({ ...allOn, ...off, hr_enabled: true })).toBe(false);
    expect(live({ ...off, hr_staff_file_enabled: true })).toEqual([]);
    expect(live({ ...off, hr_enabled: true, hr_staff_file_enabled: true })).toEqual(['staff_file']);
    expect(live({ ...off, hr_adjustments_enabled: true })).toEqual(['adjustments']);
  });
});
