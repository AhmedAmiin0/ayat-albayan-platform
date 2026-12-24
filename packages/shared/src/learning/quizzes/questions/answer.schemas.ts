import { z } from 'zod';

/** A place in a list as the child sees it, counted from 0: the written order stays unknown. */
const shownPlace = z.int().min(0).max(6);
const open = shownPlace.nullable();

export const quizAnswer = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('choice'), pick: shownPlace }),
  z.strictObject({ kind: z.literal('pairs'), picks: z.array(open).min(2).max(6) }),
  z.strictObject({ kind: z.literal('order'), picks: z.array(shownPlace).min(3).max(7) }),
  z.strictObject({ kind: z.literal('verse'), picks: z.array(open).min(1).max(3) }),
  z.strictObject({ kind: z.literal('text'), text: z.string().trim().max(300) }),
]);
export type QuizAnswer = z.infer<typeof quizAnswer>;
