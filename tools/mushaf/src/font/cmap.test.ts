import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { glyphLookup } from './index.ts';

const ttf = readFileSync(new URL('../../source/AmiriQuran-Regular.ttf', import.meta.url));

const u16 = (...values: number[]): Buffer => Buffer.from(new Uint16Array(values).buffer).swap16();

/** A font holding only a cmap: A→glyph 5 by delta, B and C through the glyph array (C unmapped). */
function tinyFont(format = 4): Buffer {
  const header = Buffer.concat([
    u16(1, 0, 1, 0, 0, 0),
    Buffer.from('cmap'),
    u16(0, 0, 0, 28, 0, 0),
  ]);
  const index = u16(0, 1, 3, 1, 0, 12);
  const segments = u16(format, 40, 0, 6, 0, 0, 0, 0x41, 0x43, 0xffff, 0, 0x41, 0x42, 0xffff);
  const deltas = u16(0xffc4, 1, 1, 0, 4, 0, 7, 0);
  return Buffer.concat([header, index, segments, deltas]);
}

describe('glyphLookup', () => {
  const has = glyphLookup(ttf);

  it('finds the glyphs the font maps', () => {
    expect(has(0x0628)).toBe(true);
    expect(has(0x06dd)).toBe(true);
    expect(has(0x0661)).toBe(true);
  });

  it('reports a code point the font lacks', () => {
    expect(has(0x1f600)).toBe(false);
    expect(has(0x4e00)).toBe(false);
  });

  it('reads glyphs by delta and through the glyph array', () => {
    const tiny = glyphLookup(tinyFont());
    expect([0x40, 0x41, 0x42, 0x43, 0x44].map(tiny)).toEqual([false, true, true, false, false]);
  });

  it('refuses a file with no cmap table or no format 4 subtable', () => {
    expect(() => glyphLookup(Buffer.alloc(12))).toThrow(/cmap/);
    expect(() => glyphLookup(tinyFont(12))).toThrow(/format 4/);
  });
});
