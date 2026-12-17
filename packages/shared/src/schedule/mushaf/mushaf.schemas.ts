import { z } from 'zod';
import { PAGE_COUNT, wordKey as anyWordKey } from '../../reports';
import { wordParts } from './mushaf-keys';
import { ayahWordCount } from './mushaf-words';

// The ayah key and the mark kinds sit beside the Quran data, so the v2 report's content can hold
// kept marks without the reports folder importing this one.
export {
  ayahKey,
  MARK_KINDS,
  markKind,
  type AyahKey,
  type MarkKind,
  type WordKey,
} from '../../reports';

const inAyah = (key: string): boolean => {
  const [surah, ayah, word] = wordParts(key);
  return word <= ayahWordCount({ surah, ayah });
};

/**
 * A word key of the shared page and its saved marks: never past its ayah's last word, so the
 * server refuses a word that does not exist (the room's messages and the save body use it).
 */
export const wordKey = anyWordKey.refine(inAyah, 'not a word');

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
