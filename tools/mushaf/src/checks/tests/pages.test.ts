import { ayahCount, mushafPageOf, SURAH_COUNT } from '@ab/shared';
import { checkValidAyahId, findPageByAyahId, PageList } from 'quran-meta/hafs';
import { describe, expect, it } from 'vitest';
import { ayahBlocks, bundle } from '../load.ts';

const refs = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1).flatMap((surah) =>
  Array.from({ length: ayahCount(surah) }, (_, j) => ({ surah, ayah: j + 1 })),
);
const keys = refs.map((r) => `${r.surah}:${r.ayah}`);
const pageByKey = new Map(ayahBlocks.map((b) => [`${b.s}:${b.a}`, b.page]));

/** quran-meta's Hafs page of the ayah at a global position (1–6236). */
const metaPage = (id: number): number => {
  checkValidAyahId(id);
  return findPageByAyahId(id);
};

describe('pages', () => {
  it('numbers 604 pages in order', () => {
    expect(bundle.pages.map((p) => p.p)).toEqual(Array.from({ length: 604 }, (_, i) => i + 1));
  });

  it('puts every ayah on exactly one page, in mushaf order', () => {
    expect(ayahBlocks.map((b) => `${b.s}:${b.a}`)).toEqual(keys);
    const pages = ayahBlocks.map((b) => b.page);
    expect(pages.every((p, i) => p >= (pages[i - 1] ?? 1))).toBe(true);
  });

  it("places every ayah on quran-meta's Hafs page", () => {
    expect(keys.filter((key, i) => pageByKey.get(key) !== metaPage(i + 1))).toEqual([]);
  });

  it('agrees with the page starts the shared package embeds', () => {
    expect(refs.filter((ref, i) => mushafPageOf(ref) !== metaPage(i + 1))).toEqual([]);
  });

  it("starts each page at quran-meta's first ayah of that page", () => {
    const starts = bundle.pages.map((p) => p.b.find((b) => b.t === 'ayah'));
    const positions = starts.map((b) => keys.indexOf(`${b?.s ?? 0}:${b?.a ?? 0}`) + 1);
    expect(positions).toEqual(PageList.slice(1, 605));
  });
});
