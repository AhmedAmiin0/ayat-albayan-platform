import { z } from 'zod';

const ANSWER_FAILURES = [
  'missing_key',
  'bad_key',
  'busy',
  'timeout',
  'unreachable',
  'bad_answer',
] as const;
export const answerFailureSchema = z.enum(ANSWER_FAILURES);
export type AnswerFailure = z.infer<typeof answerFailureSchema>;
