import { ayahCount, SURAH_COUNT } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ayahBlocks, bundle } from '../load.ts';

const blocksOfKind = (t: string) => bundle.pages.flatMap((p) => p.b.filter((b) => b.t === t));
const surahs = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);

describe('text structure', () => {
  it('holds 114 surahs, each titled once', () => {
    expect(new Set(ayahBlocks.map((b) => b.s)).size).toBe(114);
    expect(blocksOfKind('surah')).toEqual(surahs.map((s) => ({ t: 'surah', s })));
  });

  it('holds 6236 verses', () => {
    expect(ayahBlocks).toHaveLength(6236);
  });

  it('gives every surah its shared ayah count', () => {
    const counts = surahs.map((s) => ayahBlocks.filter((b) => b.s === s).length);
    expect(counts).toEqual(surahs.map(ayahCount));
  });

  it('heads every surah but 1 and 9 with the basmala, right after its title', () => {
    expect(blocksOfKind('basmala')).toHaveLength(112);
    const after = bundle.pages.flatMap((p) =>
      p.b.flatMap((b, i) => (b.t === 'basmala' ? [p.b[i - 1]] : [])),
    );
    const titled = surahs.filter((s) => s !== 1 && s !== 9).map((s) => ({ t: 'surah', s }));
    expect(after).toEqual(titled);
  });

  it('carries the Tanzil credit on every page', () => {
    expect(new Set(bundle.pages.map((p) => p.c))).toEqual(
      new Set([
        'Tanzil Quran Text (Uthmani, Version 1.1), Copyright (C) 2007-2026 Tanzil Project, ' +
          'CC BY 3.0, tanzil.net',
      ]),
    );
  });
});
