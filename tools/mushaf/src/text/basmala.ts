import type { Opening, Verse } from './text.types.ts';

export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

const SHADDA = /\u0651/g;
const bare = (token: string): string => token.replace(SHADDA, '');
const BARE_TOKENS = BASMALA.split(' ').map(bare);
const SIZE = BARE_TOKENS.length;

/** Al-Fatiha counts its basmala as ayah 1 and at-Tawba has none. */
const NO_HEADING = new Set([1, 9]);

const opensWithHeading = (v: Verse): boolean => v.a === 1 && !NO_HEADING.has(v.s);
const startsWithBasmala = (tokens: readonly string[]): boolean =>
  BARE_TOKENS.every((b, i) => bare(tokens[i] ?? '') === b);

/**
 * The source prefixes ayah 1 of every other surah with the basmala; it is shown as a heading and
 * its words are not counted. Two surahs spell its first token with a shadda: matched without it,
 * kept as written.
 */
export function splitBasmala(v: Verse): Opening {
  if (!opensWithHeading(v)) return { tokens: v.tokens };
  if (!startsWithBasmala(v.tokens) || v.tokens.length <= SIZE) {
    throw new Error(`${v.s}:1 does not open with the basmala followed by the ayah`);
  }
  return { basmala: v.tokens.slice(0, SIZE).join(' '), tokens: v.tokens.slice(SIZE) };
}
