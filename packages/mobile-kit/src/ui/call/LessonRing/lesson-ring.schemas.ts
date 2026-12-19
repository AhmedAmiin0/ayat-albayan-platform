import { z } from 'zod';

/** Who presses: the staff app rings a student, the family app rings the teacher (docs/79 §2). */
export const RING_SIDES = ['staff', 'family'] as const;
export const ringSideSchema = z.enum(RING_SIDES);
export type RingSide = z.infer<typeof ringSideSchema>;
