import { z } from 'zod';

/** Where a teacher's materials go: the next lesson (the default) or the last held one. */
export const MATERIAL_LESSON_KINDS = ['next', 'last'] as const;
export const materialLessonKindSchema = z.enum(MATERIAL_LESSON_KINDS);
export type MaterialLessonKind = z.infer<typeof materialLessonKindSchema>;
