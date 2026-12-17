import { z } from 'zod';
import { isAyah } from './quran-ayahs';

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

/**
 * `surah:ayah:word`, word counted from 1 as in the KFGQPC word dataset (docs/73), so a mark saved
 * today still names the same word when a 15-line layout arrives. The shared page's own contracts
 * (`@ab/shared/mushaf`) also refuse a word past its ayah's last word; that table stays out of
 * this root module so the apps' entry chunks do not carry it.
 */
export const wordKey = z
  .string()
  .regex(/^\d{1,3}:\d{1,3}:\d{1,3}$/)
  .refine((k) => inMushaf(k) && (partsOf(k)[2] ?? 0) >= 1, 'not a word');
export type WordKey = z.infer<typeof wordKey>;
