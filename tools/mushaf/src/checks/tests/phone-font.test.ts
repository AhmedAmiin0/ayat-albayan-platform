import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { PHONE_FONT_FILE } from '../../bundle/index.ts';
import { bundle, sources } from '../load.ts';

/** Phones load fonts with Android's Typeface and iOS CoreText: TrueType, never woff2. */
const FONT_MAX = 200 * 1024;

describe('the phone copy of the font', () => {
  it('is the pinned TrueType source, byte for byte', () => {
    expect(bundle.files.get(PHONE_FONT_FILE)?.equals(sources.ttf)).toBe(true);
  });

  it('starts with the TrueType signature', () => {
    expect(sources.ttf.readUInt32BE(0)).toBe(0x00010000);
  });

  it('keeps within the 200 KB font budget, and is smaller still over the wire', () => {
    expect(sources.ttf.length).toBeLessThanOrEqual(FONT_MAX);
    expect(gzipSync(sources.ttf).length).toBeLessThan(sources.ttf.length);
  });
});
