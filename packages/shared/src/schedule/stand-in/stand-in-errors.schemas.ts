import { z } from 'zod';

/** What moving a lesson to another teacher answers while the part is on (hr.standIn.errors). */
export const STAND_IN_ERRORS = ['gender_rule'] as const;
export const standInErrorSchema = z.enum(STAND_IN_ERRORS);
export type StandInError = z.infer<typeof standInErrorSchema>;
