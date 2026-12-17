// The ayah bounds alone, apart from the rest of the mushaf metadata: an ayah or word key check
// sits in the report schema every app loads first, and a bundler keeps a whole module wherever
// one of its exports is needed, so the page and juz tables stay out of the apps' entry chunks.

export const SURAH_COUNT = 114;

/** A place in the mushaf: surah 1–114, ayah 1–its count. */
export interface AyahRef {
  surah: number;
  ayah: number;
}

/** Ayah count of each surah (quran-meta 7.0.0, as quran-data.ts); index 0 = surah 1. */
export const AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112,
  78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37,
  35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52,
  44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8,
  8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

export const isSurah = (surah: number): boolean =>
  Number.isInteger(surah) && surah >= 1 && surah <= SURAH_COUNT;

/** Ayah count of a surah; 0 when the number is not a surah. */
export function ayahCount(surah: number): number {
  return isSurah(surah) ? (AYAH_COUNTS[surah - 1] ?? 0) : 0;
}

export function isAyah(ref: AyahRef): boolean {
  return Number.isInteger(ref.ayah) && ref.ayah >= 1 && ref.ayah <= ayahCount(ref.surah);
}
