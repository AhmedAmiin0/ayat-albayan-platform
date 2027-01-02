import { z } from 'zod';
import { examPlan } from '../exam';
import { markRules } from '../schemes';
import { readyQuizBody } from './quiz-body.schemas';

/** The page files whose words the keys count: `MUSHAF_SET` on the day it was given. */
const textSet = z.string().regex(/^[0-9a-f]{10}$/);

/**
 * What was given, frozen: a result is made from this and from nothing else, so no later edit of a
 * quiz, a scheme or the Quran text changes it.
 */
export const quizVersionBody = z.discriminatedUnion('way', [
  z.strictObject({
    way: z.literal('written'),
    quiz: readyQuizBody,
    rules: markRules,
    text_set: textSet,
  }),
  z.strictObject({ way: z.literal('oral'), plan: examPlan, text_set: textSet }),
]);
export type QuizVersionBody = z.infer<typeof quizVersionBody>;
