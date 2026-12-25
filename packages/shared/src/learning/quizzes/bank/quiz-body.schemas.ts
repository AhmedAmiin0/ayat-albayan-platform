import { z } from 'zod';
import { quarters } from '../points';
import { quizQuestion } from '../questions';
import { clockMinutes, triesCount } from '../sitting';

export const quizKind = z.enum(['quiz', 'exam']);
export type QuizKind = z.infer<typeof quizKind>;

/** One to ten points a question. */
const questionPoints = quarters.min(4).max(40);

export const quizItem = z.strictObject({ question: quizQuestion, points: questionPoints });
export type QuizItem = z.infer<typeof quizItem>;

/** What stands under «options» when it is given; `minutes` is null without a clock. */
export const quizOptions = z.strictObject({ tries: triesCount, minutes: clockMinutes.nullable() });
export type QuizOptions = z.infer<typeof quizOptions>;

/** A quiz is one document: every question stands in it whole, copied from the bank. */
export const quizBody = z.strictObject({
  questions: z.array(quizItem).max(40),
  options: quizOptions,
});
export type QuizBody = z.infer<typeof quizBody>;

export const readyQuizBody = quizBody.refine(
  ({ questions }) => questions.length > 0,
  'no_question',
);
