import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { glyphLookup } from '../../font/index.ts';
import { SOURCE_NAMES } from '../../source/index.ts';
import { ayahBlocks, bundle, SOURCE } from '../load.ts';

const has = glyphLookup(readFileSync(join(SOURCE, SOURCE_NAMES.ttf)));

const headings = bundle.pages.flatMap((p) =>
  p.b.flatMap((b) => (b.t === 'basmala' ? [b.text] : [])),
);
const text = [...ayahBlocks.flatMap((b) => b.w), ...headings].join(' ');

/** The ayah end mark (U+06DD) and the Arabic-Indic digits the pages draw beside the text. */
const PAGE_MARKS = '\u06DD\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';

const hex = (ch: string): string => (ch.codePointAt(0) ?? 0).toString(16);
const missing = (chars: string): string[] =>
  [...new Set(chars)].filter((ch) => !has(ch.codePointAt(0) ?? 0)).map(hex);

describe('font coverage', () => {
  it('has a glyph for every code point of the text and the headings', () => {
    expect(text.length).toBeGreaterThan(0);
    expect(missing(text)).toEqual([]);
  });

  it('has the ayah end mark and the Arabic-Indic digits', () => {
    expect(missing(PAGE_MARKS)).toEqual([]);
  });
});
