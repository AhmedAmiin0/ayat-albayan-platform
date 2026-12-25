import { girlListSchema } from '@ab/schedule';
import { z } from 'zod';

/** The line above a list of teachers; `nobody`: asked for a girl, and no woman is there. */
export const teacherListKindSchema = z.enum([...girlListSchema.options, 'nobody', 'ordinary']);
export type TeacherListKind = z.infer<typeof teacherListKindSchema>;

/** The word on a card: a key of the texts `genderRule`. */
export const teacherCardTagSchema = z.enum(['hers', 'woman', 'man']);
export type TeacherCardTag = z.infer<typeof teacherCardTagSchema>;
