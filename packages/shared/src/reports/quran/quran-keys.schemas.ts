import { z } from 'zod';
import { isAyah } from './quran';
import { ayahWordCount } from './quran-words';

export const MARK_KINDS = ['mistake', 'tajweed', 'note'] as const;
export const markKind = z.enum(MARK_KINDS);
export type MarkKind = z.infer<typeof markKind>;

const KEY = /^(\d{1,3}):(\d{1,3})(?::(\d{1,3}))?$/;
const partsOf = (key: string): number[] => (KEY.exec(key) ?? []).slice(1).map(Number);
const inMushaf = (key: string): boolean => {
  const [surah = 0, ayah = 0] = partsOf(key);
  return isAyah({ surah, ayah });
};

/** `surah:ayah`, both inside the mushaf. */
export const ayahKey = z
  .string()
  .regex(/^\d{1,3}:\d{1,3}$/)
  .refine(inMushaf, 'not an ayah');
export type AyahKey = z.infer<typeof ayahKey>;

const isWord = (key: string): boolean => {
  const [surah = 0, ayah = 0, word = 0] = partsOf(key);
  return word >= 1 && word <= ayahWordCount({ surah, ayah });
};

/**
 * `surah:ayah:word`, word counted from 1 as in the KFGQPC word dataset (docs/73), so a mark saved
 * today still names the same word when a 15-line layout arrives; never past the ayah's last word.
 */
export const wordKey = z
  .string()
  .regex(/^\d{1,3}:\d{1,3}:\d{1,3}$/)
  .refine(isWord, 'not a word');
export type WordKey = z.infer<typeof wordKey>;
