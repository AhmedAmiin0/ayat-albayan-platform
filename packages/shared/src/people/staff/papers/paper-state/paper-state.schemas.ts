import { z } from 'zod';
import { LAST_DAY_STATES } from '../last-day';

/** `waiting`: the person sent it and the office has not accepted it yet. */
export const STAFF_PAPER_STATES = [...LAST_DAY_STATES, 'waiting'] as const;
export const staffPaperStateSchema = z.enum(STAFF_PAPER_STATES);
export type StaffPaperState = z.infer<typeof staffPaperStateSchema>;
