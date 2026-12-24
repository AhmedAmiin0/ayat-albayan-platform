import { HR_SWITCH_KEYS, SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { hrSettingsView, hrSettingsViewSchema, hrValueRows } from '../index';

const live = (over: Partial<typeof SETTING_DEFAULTS>) =>
  hrSettingsView({ ...SETTING_DEFAULTS, ...over })
    .parts.filter((p) => p.live)
    .map((p) => p.part);

describe('hrSettingsView (docs/81-hr.md §1, §2)', () => {
  it('starts with every switch off and the defaults of the table', () => {
    const view = hrSettingsView(SETTING_DEFAULTS);
    expect(hrSettingsViewSchema.parse(view)).toEqual(view);
    expect(view).toEqual({
      on: false,
      parts: [
        { part: 'leave_lessons', on: false, live: false, needs: null, mastered: false },
        { part: 'staff_file', on: false, live: false, needs: null, mastered: true },
        { part: 'leave_requests', on: false, live: false, needs: 'staff_file', mastered: true },
        { part: 'adjustments', on: false, live: false, needs: null, mastered: false },
        { part: 'pay_run', on: false, live: false, needs: 'staff_file', mastered: true },
      ],
      leave_approval: 'direct',
      pay_two_people: true,
      pay_alert_percent: 20,
      pay_run_day: 28,
      pay_staff_sees: true,
      sales_pay_from: null,
      staff_pay_from: null,
    });
  });

  it('keeps a dependent part on but not live while the staff file is off', () => {
    const stored = { ...SETTING_DEFAULTS, hr_enabled: true, hr_pay_run_enabled: true };
    const payRun = hrSettingsView(stored).parts.find((p) => p.part === 'pay_run');
    expect(payRun).toMatchObject({ on: true, live: false });
    expect(live({ ...stored, hr_staff_file_enabled: true })).toEqual(['staff_file', 'pay_run']);
  });

  it('keeps the two base parts live with the module off, and every switch as stored', () => {
    const stored = Object.fromEntries(HR_SWITCH_KEYS.map((key) => [key, key !== 'hr_enabled']));
    const view = hrSettingsView({ ...SETTING_DEFAULTS, ...stored });
    expect(view.on).toBe(false);
    expect(view.parts.every((p) => p.on)).toBe(true);
    expect(live(stored)).toEqual(['leave_lessons', 'adjustments']);
  });

  it('reads a stored month, and an unreadable one as none', () => {
    const view = hrSettingsView({
      ...SETTING_DEFAULTS,
      hr_sales_pay_from: '2027-03',
      hr_staff_pay_from: '2027-13',
    });
    expect([view.sales_pay_from, view.staff_pay_from]).toEqual(['2027-03', null]);
  });
});

describe('hrValueRows', () => {
  it('names only the values of the patch', () => {
    const rows = Object.entries(hrValueRows({ pay_run_day: 25, pay_staff_sees: false }));
    expect(Object.fromEntries(rows.filter(([, value]) => value !== undefined))).toEqual({
      hr_pay_run_day: 25,
      hr_pay_staff_sees: false,
    });
  });

  it('stores a month as it is and a cleared one as empty', () => {
    expect(hrValueRows({ sales_pay_from: '2027-01', staff_pay_from: null })).toMatchObject({
      hr_sales_pay_from: '2027-01',
      hr_staff_pay_from: '',
    });
  });
});
