import { z } from 'zod';
import { dayTimeSchema } from '../../schemas';

/** The weekly days of a group, each with its own time on the group's wall clock. */
export const groupTimesSchema = z
  .array(dayTimeSchema)
  .min(1)
  .max(7)
  .refine((times) => new Set(times.map((time) => time.weekday)).size === times.length, {
    message: 'duplicate_day',
  });
export type GroupTimes = z.infer<typeof groupTimesSchema>;
