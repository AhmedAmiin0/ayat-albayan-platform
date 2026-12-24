import { describe, expect, it } from 'vitest';
import { hrConfigRoutes as routes, hrValuesPatchSchema } from '../index';

describe('hrConfigRoutes', () => {
  it.each([
    ['view', { method: 'GET', path: '/hr/settings', permissions: ['settings.read'] }],
    [
      'setPart',
      { method: 'PUT', path: '/hr/settings/parts/:part', permissions: ['settings.write'] },
    ],
    ['saveValues', { method: 'PATCH', path: '/hr/settings', permissions: ['settings.write'] }],
  ] as const)('%s is %o', (name, route) => {
    expect(routes[name]).toMatchObject({ ...route, tags: ['hr'] });
  });

  it('flips the module or one of its parts, nothing else', () => {
    const accepts = (part: string) => routes.setPart.params.safeParse({ part }).success;
    expect(['module', 'pay_run', 'hr_enabled', 'payroll'].map(accepts)).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(routes.setPart.body.safeParse({ on: 'yes' }).success).toBe(false);
  });
});

describe('hrValuesPatchSchema', () => {
  const accepts = (patch: unknown) => hrValuesPatchSchema.safeParse(patch).success;

  it.each([
    { leave_approval: 'leader_office' },
    { pay_alert_percent: 0 },
    { pay_alert_percent: 100 },
    { pay_run_day: 1, pay_two_people: false },
    { sales_pay_from: '2027-01', staff_pay_from: null },
  ])('takes %o', (patch) => {
    expect(accepts(patch)).toBe(true);
  });

  it.each([
    {},
    { on: true },
    { leave_approval: 'manager' },
    { pay_alert_percent: 101 },
    { pay_run_day: 0 },
    { pay_run_day: 29 },
    { sales_pay_from: '2027-13' },
    { staff_pay_from: '' },
  ])('refuses %o', (patch) => {
    expect(accepts(patch)).toBe(false);
  });
});
