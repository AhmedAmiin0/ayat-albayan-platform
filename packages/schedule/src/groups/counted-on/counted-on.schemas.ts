import { z } from 'zod';

/** What the lessons of a rule are counted on: the check of schedule_rules.counted_on. */
export const countedOnSchema = z.enum(['package', 'seat']);
export type CountedOn = z.infer<typeof countedOnSchema>;
