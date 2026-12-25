import { z } from 'zod';
import { ayahWordCount } from '../../../schedule/mushaf';
import { ayahRef, mediaRef, typedText } from '../primitives';

/** What a teacher types in one field of a question. */
export const questionText = typedText(300);

const wordNo = z.int().min(1);

const wordsOf = (key: string): number => {
  const [surah = 0, ayah = 0] = key.split(':').map(Number);
  return ayahWordCount({ surah, ayah });
};

const textPart = z.strictObject({ t: z.literal('text'), text: questionText });
const ayahPart = z
  .strictObject({ t: z.literal('ayah'), ayah: ayahRef, from: wordNo, to: wordNo })
  .refine(({ ayah, from, to }) => from <= to && to <= wordsOf(ayah), 'words_outside');
const imagePart = z.strictObject({ t: z.literal('image'), media: mediaRef });
const soundPart = z.strictObject({ t: z.literal('sound'), media: mediaRef });

export const questionPart = z.discriminatedUnion('t', [textPart, ayahPart, imagePart, soundPart]);
export type QuestionPart = z.infer<typeof questionPart>;
