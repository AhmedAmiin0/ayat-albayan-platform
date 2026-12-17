import { JUZ_COUNT, juzPages, SURAH_COUNT, type WordKey } from '@ab/shared';
import { firstPageOfSurah, type MushafPage, wordParts } from '@ab/shared/mushaf';

const SURAHS = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);
const JUZ = Array.from({ length: JUZ_COUNT }, (_, i) => i + 1);

/** The surah the page toolbar names: the first one starting on the page, else the one running. */
export function surahOnPage(page: number): number {
  const starting = SURAHS.find((s) => firstPageOfSurah(s) === page);
  return starting ?? SURAHS.findLast((s) => firstPageOfSurah(s) < page) ?? 1;
}

/** The juz a page belongs to (the later one when a juz starts on it). */
export const juzOfPage = (page: number): number =>
  JUZ.findLast((j) => juzPages(j).first <= page) ?? 1;

/** A word's text when it is on `page`; null otherwise (another page, or none loaded yet). */
export function wordTextOf(page: MushafPage | undefined, word: WordKey): string | null {
  const [s, a, w] = wordParts(word);
  const ayah = page?.b.find((b) => b.t === 'ayah' && b.s === s && b.a === a);
  return ayah?.t === 'ayah' ? (ayah.w[w - 1] ?? null) : null;
}
