import { z } from 'zod';

/** How a paper or a contract stands by its last day; no last day is always `valid`. */
export const LAST_DAY_STATES = ['valid', 'ending', 'ended'] as const;
export const lastDayStateSchema = z.enum(LAST_DAY_STATES);
export type LastDayState = z.infer<typeof lastDayStateSchema>;
