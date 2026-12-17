import { ayahCount, mushafPageOf, PAGE_COUNT } from '../../reports';
import { MUSHAF_SET } from './mushaf-set';

const ROOT = `/mushaf/${MUSHAF_SET}`;

/** A page file on the web host; the set hash in the path lets it be cached as immutable. */
export const mushafPagePath = (page: number): string => `${ROOT}/${page}.json`;

export const MUSHAF_FONT_PATH = `${ROOT}/amiri-quran.woff2`;

/** The same font as TrueType, for the phones: their font loaders read no woff2. */
export const MUSHAF_FONT_TTF_PATH = `${ROOT}/amiri-quran.ttf`;

export const MUSHAF_FONT_FAMILY = 'AB Mushaf';

/** The page a surah starts on (its first ayah). */
export const firstPageOfSurah = (surah: number): number => mushafPageOf({ surah, ayah: 1 });

/** The page a surah ends on. */
export const lastPageOfSurah = (surah: number): number =>
  mushafPageOf({ surah, ayah: ayahCount(surah) });

const inBook = (page: number): boolean => page >= 1 && page <= PAGE_COUNT;

/** The pages kept ready around the open one: itself, then the next and the previous. */
export const pagesAround = (page: number): number[] =>
  [page, page + 1, page - 1].filter(inBook);
