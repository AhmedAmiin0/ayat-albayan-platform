import { z } from 'zod';
import { quizGrade } from '../schemes';

/** The academy's one choice for every result a family sees. */
export const resultShow = z.enum(['word', 'number', 'both']);
export type ResultShow = z.infer<typeof resultShow>;

/** Null = not for the family. */
export const familyResultView = z.strictObject({
  grade: quizGrade.nullable(),
  points: z.int().min(0).nullable(),
  out_of: z.int().min(0).nullable(),
  passed: z.boolean().nullable(),
});
export type FamilyResult = z.infer<typeof familyResultView>;

export const correctionRefusalCode = z.enum(['questions_changed']);
export type CorrectionRefusal = z.infer<typeof correctionRefusalCode>;
