import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { typedBookSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { glyphLookup } from '../../font/index.ts';
import { SOURCE_NAMES } from '../../source/index.ts';
import { REPO_ROOT } from '../../output/index.ts';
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

/** Every verse and heading of the typed books (docs/74 Phase 2), drawn in the same face. */
const BOOKS_DIR = join(REPO_ROOT, 'docs', 'books');
const bookFiles = readdirSync(BOOKS_DIR).filter((f) => f.endsWith('.json'));
const bookText = (file: string): string => {
  const raw: unknown = JSON.parse(readFileSync(join(BOOKS_DIR, file), 'utf8'));
  return typedBookSchema
    .parse(raw)
    .chapters.flatMap((c) => [c.title, ...c.verses.flatMap((v) => [v.sadr, v.ajuz])])
    .join(' ');
};

describe('font coverage', () => {
  it.each(bookFiles)('has a glyph for every code point of the typed book %s', (file) => {
    expect(missing(bookText(file))).toEqual([]);
  });

  it('has a glyph for every code point of the text and the headings', () => {
    expect(text.length).toBeGreaterThan(0);
    expect(missing(text)).toEqual([]);
  });

  it('has the ayah end mark and the Arabic-Indic digits', () => {
    expect(missing(PAGE_MARKS)).toEqual([]);
  });
});
