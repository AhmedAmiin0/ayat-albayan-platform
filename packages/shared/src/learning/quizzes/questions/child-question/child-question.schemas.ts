import { z } from 'zod';
import { ayahKey, wordKey } from '../../../../schedule/mushaf';
import { questionPart } from '../question-parts.schemas';

const parts = z.array(questionPart);

/**
 * What a child's device gets before the answers may be seen. Strict and with other field names
 * than the stored question (`shown` for a mixed list), so a stored one never passes by mistake.
 * A verse gap has to name its word: devices draw the text themselves and it is practice.
 */
export const questionForChild = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('choice'), stem: parts, choices: parts }),
  z.strictObject({ kind: z.literal('pairs'), stem: parts, left: parts, shown: parts }),
  z.strictObject({ kind: z.literal('order'), stem: parts, shown: parts }),
  z.strictObject({
    kind: z.literal('verse'),
    ayah: ayahKey,
    gaps: z.array(z.strictObject({ word: wordKey, shown: z.array(wordKey) })),
  }),
  z.strictObject({ kind: z.literal('text'), stem: parts }),
]);
export type QuestionForChild = z.infer<typeof questionForChild>;
