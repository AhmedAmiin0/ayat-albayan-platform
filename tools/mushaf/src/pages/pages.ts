import { mushafPageOf, PAGE_COUNT } from '@ab/shared';
import { mushafPage } from '@ab/shared/mushaf';
import type { MushafBlock, MushafPage } from '@ab/shared/mushaf';
import type { Ayah } from '../text/index.ts';

/** A surah's first ayah brings its title (every surah) and its basmala heading (if any). */
export function blocksOf(ayah: Ayah): MushafBlock[] {
  const title: MushafBlock[] = ayah.a === 1 ? [{ t: 'surah', s: ayah.s }] : [];
  const heading: MushafBlock[] =
    ayah.basmala === undefined ? [] : [{ t: 'basmala', text: ayah.basmala }];
  return [...title, ...heading, { t: 'ayah', s: ayah.s, a: ayah.a, w: ayah.w }];
}

/** Ayahs in mushaf order → the 604 pages, each checked against the shared page schema. */
export function toPages(ayahs: readonly Ayah[], credit: string): MushafPage[] {
  const blocks = Array.from({ length: PAGE_COUNT }, (): MushafBlock[] => []);
  for (const ayah of ayahs) {
    blocks[mushafPageOf({ surah: ayah.s, ayah: ayah.a }) - 1]?.push(...blocksOf(ayah));
  }
  return blocks.map((b, i) => mushafPage.parse({ v: 1, p: i + 1, b, c: credit }));
}
