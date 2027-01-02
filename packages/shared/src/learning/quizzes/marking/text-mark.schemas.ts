import { z } from 'zod';

/** The three buttons for a written answer. */
export const textMark = z.enum(['right', 'partly', 'wrong']);
export type TextMark = z.infer<typeof textMark>;

export const quizSumSchema = z.strictObject({
  points: z.int().min(0),
  out_of: z.int().min(0),
  waiting: z.int().min(0),
});
export type QuizSum = z.infer<typeof quizSumSchema>;
