import { z } from 'zod';

/** Why a save is refused, in the order the checks run. */
export const SAVE_REFUSALS = ['not_lesson_teacher', 'student_not_on_lesson'] as const;
export const saveRefusalSchema = z.enum(SAVE_REFUSALS);
export type SaveRefusal = z.infer<typeof saveRefusalSchema>;

/** save_word_marks answers one row (migration 20261219000110). */
const savedRow = z.strictObject({ saved: z.int().min(0), replayed: z.boolean() });
export const savedRows = z.tuple([savedRow], savedRow);
