import { z } from 'zod';
import { wordKey } from '../../../schedule/mushaf';

/** An item by its `itemKey`. */
const item = z.string().regex(/^[0-9a-z]{1,7}$/);

export const quizAnswer = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('choice'), pick: item }),
  z.strictObject({ kind: z.literal('pairs'), picks: z.array(item.nullable()).min(2).max(6) }),
  z.strictObject({ kind: z.literal('order'), picks: z.array(item).min(3).max(7) }),
  z.strictObject({ kind: z.literal('verse'), picks: z.array(wordKey.nullable()).min(1).max(3) }),
  z.strictObject({ kind: z.literal('text'), text: z.string().trim().max(300) }),
]);
export type QuizAnswer = z.infer<typeof quizAnswer>;
