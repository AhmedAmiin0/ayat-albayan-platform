import { z } from 'zod';
import { isAyah, PAGE_COUNT } from '../../reports/quran';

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
 * today still names the same word when a 15-line layout arrives.
 */
export const wordKey = z
  .string()
  .regex(/^\d{1,3}:\d{1,3}:\d{1,3}$/)
  .refine((k) => inMushaf(k) && (partsOf(k)[2] ?? 0) >= 1, 'not a word');
export type WordKey = z.infer<typeof wordKey>;

export const pageNumber = z.int().min(1).max(PAGE_COUNT);

const surahBlock = z.strictObject({ t: z.literal('surah'), s: z.int().min(1).max(114) });
const basmalaBlock = z.strictObject({ t: z.literal('basmala'), text: z.string().min(1) });
/** `w[i]` is word i + 1; a joined word keeps the source's inner space. */
const ayahBlock = z.strictObject({
  t: z.literal('ayah'),
  s: z.int().min(1).max(114),
  a: z.int().min(1).max(286),
  w: z.array(z.string().min(1)).min(1),
});

/**
 * One generated page file (`/mushaf/<set>/<page>.json`). `c` is the text publisher's notice line,
 * which Tanzil's terms require in every file derived from its text.
 */
export const mushafPage = z.strictObject({
  v: z.literal(1),
  p: pageNumber,
  b: z.array(z.discriminatedUnion('t', [surahBlock, basmalaBlock, ayahBlock])).min(1),
  c: z.string().min(1).optional(),
});
export type MushafPage = z.infer<typeof mushafPage>;
export type MushafBlock = MushafPage['b'][number];
