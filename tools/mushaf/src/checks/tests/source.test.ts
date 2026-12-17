import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBundle } from '../../bundle/index.ts';
import { parseSums, sha256Hex, SOURCE_NAMES } from '../../source/index.ts';
import { SOURCE, sources } from '../load.ts';

/** The hash the publisher's download returned (tools/mushaf/source/SOURCES.md). */
const TANZIL_SHA256 = 'ac0724796cbbda0f4801470fbbd11d0f3c5802067bae0493466d0128b0c667af';

describe('pinned sources', () => {
  it("matches Tanzil's file byte for byte", () => {
    expect(sha256Hex(sources.text)).toBe(TANZIL_SHA256);
    expect(parseSums(sources.sums).get(SOURCE_NAMES.text)).toBe(TANZIL_SHA256);
  });

  it('pins every source file it holds', () => {
    const sums = parseSums(sources.sums);
    for (const name of [SOURCE_NAMES.font, SOURCE_NAMES.ttf, SOURCE_NAMES.ofl]) {
      expect(sha256Hex(readFileSync(join(SOURCE, name))), name).toBe(sums.get(name));
    }
  });

  it('refuses to generate from a changed text, font or licence', () => {
    const changed = Buffer.from(sources.text);
    changed[0] = 0x20;
    expect(() => buildBundle({ ...sources, text: changed })).toThrow(/not the pinned/);
    expect(() => buildBundle({ ...sources, font: Buffer.from('x') })).toThrow(/woff2/);
    expect(() => buildBundle({ ...sources, ttf: Buffer.from('x') })).toThrow(/ttf/);
    expect(() => buildBundle({ ...sources, ofl: Buffer.from('x') })).toThrow(/OFL/);
  });
});
