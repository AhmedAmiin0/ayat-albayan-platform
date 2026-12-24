import { z } from 'zod';
import { id } from '@ab/core';
import { ayahKey, ayahWordCount } from '../../../schedule/mushaf';

const AYAH_BRACKETS = /[\uFD3E\uFD3F]/;

/** Typed text holds no ayah: the Quran comes from the page files only, by its key. */
export const typedText = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine((typed) => !AYAH_BRACKETS.test(typed), 'use_ayah_button');

const wordNo = z.int().min(1);

const wordsOf = (key: string): number => {
  const [surah = 0, ayah = 0] = key.split(':').map(Number);
  return ayahWordCount({ surah, ayah });
};

const textPart = z.strictObject({ t: z.literal('text'), text: typedText });
const ayahPart = z
  .strictObject({ t: z.literal('ayah'), ayah: ayahKey, from: wordNo, to: wordNo })
  .refine(({ ayah, from, to }) => from <= to && to <= wordsOf(ayah), 'words_outside');
const imagePart = z.strictObject({ t: z.literal('image'), media: id() });
const soundPart = z.strictObject({ t: z.literal('sound'), media: id() });

export const questionPart = z.discriminatedUnion('t', [textPart, ayahPart, imagePart, soundPart]);
export type QuestionPart = z.infer<typeof questionPart>;
