import { attachMarks } from './marks.ts';
import { joinPairs } from './joins.ts';
import { splitBasmala } from './basmala.ts';
import type { Ayah, Verse } from './text.types.ts';

/** Verses → ayahs with keyed words: basmala heading off, marks attached, pairs joined. */
export function toAyahs(verses: readonly Verse[]): Ayah[] {
  return verses.map((v) => {
    const { basmala, tokens } = splitBasmala(v);
    const w = joinPairs({ ...v, tokens: attachMarks(tokens) });
    return basmala === undefined ? { s: v.s, a: v.a, w } : { s: v.s, a: v.a, basmala, w };
  });
}
