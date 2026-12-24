import type { z } from 'zod';
import type { hrPartSchema, hrSwitchKeySchema, hrSwitchSchema } from './hr-parts';
import type { hrLeaveApprovalSchema, hrValueKeySchema } from './hr-values';

export type HrPart = z.infer<typeof hrPartSchema>;
export type HrSwitch = z.infer<typeof hrSwitchSchema>;
export type HrSwitchKey = z.infer<typeof hrSwitchKeySchema>;
export type HrValueKey = z.infer<typeof hrValueKeySchema>;
export type HrLeaveApproval = z.infer<typeof hrLeaveApprovalSchema>;

/** The six switches as read from the settings store. */
export type HrSwitches = Readonly<Record<HrSwitchKey, boolean>>;
