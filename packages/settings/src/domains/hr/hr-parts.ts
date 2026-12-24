import { z } from 'zod';
import type { HrPart, HrSwitches } from './hr.types';

/** The five HR parts (docs/81-hr.md §1), in the order of the settings page. */
export const HR_PARTS = [
  'leave_lessons',
  'staff_file',
  'leave_requests',
  'adjustments',
  'pay_run',
] as const;
export const hrPartSchema = z.enum(HR_PARTS);

/** What PUT /hr/settings/parts/:part may flip: the whole module, or one part. */
export const HR_SWITCHES = ['module', ...HR_PARTS] as const;
export const hrSwitchSchema = z.enum(HR_SWITCHES);

export const HR_SWITCH_KEYS = [
  'hr_enabled',
  'hr_leave_lessons_enabled',
  'hr_staff_file_enabled',
  'hr_leave_requests_enabled',
  'hr_adjustments_enabled',
  'hr_pay_run_enabled',
] as const;
export const hrSwitchKeySchema = z.enum(HR_SWITCH_KEYS);

export const HR_SWITCH_KEY = z.record(hrSwitchSchema, hrSwitchKeySchema).readonly().decode({
  module: 'hr_enabled',
  leave_lessons: 'hr_leave_lessons_enabled',
  staff_file: 'hr_staff_file_enabled',
  leave_requests: 'hr_leave_requests_enabled',
  adjustments: 'hr_adjustments_enabled',
  pay_run: 'hr_pay_run_enabled',
});

/** The part another one is built on; null = it stands alone. */
export const HR_PART_NEEDS = z.record(hrPartSchema, hrPartSchema.nullable()).readonly().decode({
  leave_lessons: null,
  staff_file: null,
  leave_requests: 'staff_file',
  adjustments: null,
  pay_run: 'staff_file',
});

const neededLive = (values: HrSwitches, needs: HrPart | null): boolean =>
  needs === null || hrPartOn(values, needs);

/** Whether a part is live: the master, its own switch and the part it needs are all on. */
export function hrPartOn(values: HrSwitches, part: HrPart): boolean {
  const own = values.hr_enabled && values[HR_SWITCH_KEY[part]];
  return own && neededLive(values, HR_PART_NEEDS[part]);
}
