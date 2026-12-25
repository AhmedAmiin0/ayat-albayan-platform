import { monthParam } from '@ab/money';
import { hrLeaveApprovalSchema, hrPartSchema, hrSwitchSchema } from '@ab/settings';
import { z } from 'zod';

/**
 * One part: its own switch, whether it is live, the part it is built on, and whether the module
 * switch governs it.
 */
const hrPartStateSchema = z.object({
  part: hrPartSchema,
  on: z.boolean(),
  live: z.boolean(),
  needs: hrPartSchema.nullable(),
  mastered: z.boolean(),
});
export type HrPartState = z.infer<typeof hrPartStateSchema>;

/** The single values of docs/81-hr.md §2. A null month leaves the summary's sums as they are. */
export const hrValuesSchema = z.object({
  leave_approval: hrLeaveApprovalSchema,
  pay_two_people: z.boolean(),
  pay_alert_percent: z.int().min(0).max(100),
  pay_run_day: z.int().min(1).max(28),
  pay_staff_sees: z.boolean(),
  sales_pay_from: monthParam.nullable(),
  staff_pay_from: monthParam.nullable(),
  papers_backup: z.boolean(),
});
export type HrValues = z.infer<typeof hrValuesSchema>;

/** GET /hr/settings, and the answer of both writes: the module's switch, its parts, the values. */
export const hrSettingsViewSchema = hrValuesSchema.extend({
  on: z.boolean(),
  parts: z.array(hrPartStateSchema),
});
export type HrSettingsView = z.infer<typeof hrSettingsViewSchema>;

export const hrPartParamsSchema = z.object({ part: hrSwitchSchema });
export const hrPartSaveSchema = z.object({ on: z.boolean() });

/** One flip: the module or a part (path) and its new state (body). */
export const hrPartToggleSchema = hrPartParamsSchema.extend(hrPartSaveSchema.shape);
export type HrPartToggle = z.infer<typeof hrPartToggleSchema>;

/** PATCH /hr/settings: only the values that change, at least one. */
export const hrValuesPatchSchema = z
  .strictObject(hrValuesSchema.partial().shape)
  .refine((patch) => Object.keys(patch).length > 0, 'empty_patch');
export type HrValuesPatch = z.infer<typeof hrValuesPatchSchema>;

/** 409: the part this one is built on is switched off. */
export const HR_PART_NEEDS_ERROR = 'hr_part_needs';

/** 409: this version of the platform does not have the part yet. */
export const HR_PART_NOT_BUILT = 'hr_part_not_built';

/** 404: a route of a part that is not live (docs/81-hr.md §1). */
export const HR_PART_OFF = 'hr_part_off';
