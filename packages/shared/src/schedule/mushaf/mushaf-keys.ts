import type { AyahKey, WordKey } from './mushaf.schemas';

export const toWordKey = (surah: number, ayah: number, word: number): WordKey =>
  `${surah}:${ayah}:${word}`;

export const toAyahKey = (surah: number, ayah: number): AyahKey => `${surah}:${ayah}`;

/** The ayah a word key belongs to (`2:255:3` → `2:255`). */
export const ayahOfWord = (key: WordKey): AyahKey => key.slice(0, key.lastIndexOf(':'));

/** [surah, ayah, word] of a word key; NaN parts for a malformed key. */
export const wordParts = (key: WordKey): [number, number, number] => {
  const [s, a, w] = key.split(':').map(Number);
  return [s ?? Number.NaN, a ?? Number.NaN, w ?? Number.NaN];
};

/** Mushaf order: surah, then ayah, then word. */
export const compareWordKeys = (x: WordKey, y: WordKey): number => {
  const [a, b] = [wordParts(x), wordParts(y)];
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
};
