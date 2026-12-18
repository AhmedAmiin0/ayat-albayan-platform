import { z } from 'zod';

/** The groups of the lesson-days picker's times, in the course zone (docs/75 call 3). */
export const PARTS_OF_DAY = ['morning', 'afternoon', 'evening', 'night'] as const;
export const partOfDaySchema = z.enum(PARTS_OF_DAY);
export type PartOfDay = z.infer<typeof partOfDaySchema>;
