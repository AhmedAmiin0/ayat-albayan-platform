import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { FONT_FILE } from '../../bundle/index.ts';
import { bundle } from '../load.ts';

/** docs/73 «Performance tests»: each page file ≤ 8 KB gzipped, the font ≤ 200 KB. */
const PAGE_GZ_MAX = 8 * 1024;
const FONT_MAX = 200 * 1024;

describe('delivery budgets', () => {
  it('keeps every page file within 8 KB gzipped', () => {
    const sizes = bundle.pages.map((p) => gzipSync(bundle.files.get(`${p.p}.json`) ?? '').length);
    expect(Math.min(...sizes)).toBeGreaterThan(0);
    expect(sizes.filter((size) => size > PAGE_GZ_MAX)).toEqual([]);
  });

  it('keeps the font within 200 KB', () => {
    const font = bundle.files.get(FONT_FILE);
    expect(font?.length ?? Infinity).toBeLessThanOrEqual(FONT_MAX);
  });
});
