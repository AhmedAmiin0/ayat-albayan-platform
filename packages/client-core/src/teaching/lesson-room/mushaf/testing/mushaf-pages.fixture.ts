// Test data only: two small page files in the shape of the generated set, for both kits' tests.
import type { MushafPage } from '@ab/shared/mushaf';

export const PAGE_ONE: MushafPage = {
  v: 1,
  p: 1,
  b: [
    { t: 'surah', s: 1 },
    { t: 'ayah', s: 1, a: 1, w: ['بِسْمِ', 'ٱللَّهِ', 'ٱلرَّحْمَٰنِ', 'ٱلرَّحِيمِ'] },
    { t: 'ayah', s: 1, a: 2, w: ['ٱلْحَمْدُ', 'لِلَّهِ', 'رَبِّ', 'ٱلْعَٰلَمِينَ'] },
    { t: 'ayah', s: 1, a: 3, w: ['ٱلرَّحْمَٰنِ', 'ٱلرَّحِيمِ'] },
  ],
  c: 'Tanzil Quran Text, tanzil.net',
};

export const PAGE_TWO: MushafPage = {
  v: 1,
  p: 2,
  b: [
    { t: 'surah', s: 2 },
    { t: 'basmala', text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
    { t: 'ayah', s: 2, a: 1, w: ['الٓمٓ'] },
    { t: 'ayah', s: 2, a: 2, w: ['ذَٰلِكَ', 'ٱلْكِتَٰبُ', 'لَا', 'رَيْبَ'] },
  ],
};

const pageOf = (path: string): number => Number(path.split('/').at(-1)?.replace('.json', ''));

/** Page 1 and 2 as above; any other page is page 2's text under its own number. */
export function pageFileAt(path: string): MushafPage {
  const page = pageOf(path);
  return page === 1 ? PAGE_ONE : { ...PAGE_TWO, p: page };
}
