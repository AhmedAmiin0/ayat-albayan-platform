import type { MushafPage } from '@ab/shared/mushaf';

export const WORD_COUNTS_MODULE = 'packages/shared/src/schedule/mushaf/mushaf-word-counts.ts';

/** Two base-36 digits hold up to 1295 words, far above the longest ayah (2:282, 128 words). */
const DIGITS = 2;
const PER_LINE = 90;

const packed = (pages: readonly MushafPage[]): string =>
  pages
    .flatMap((page) => page.b.flatMap((b) => (b.t === 'ayah' ? [b.w.length] : [])))
    .map((n) => n.toString(36).padStart(DIGITS, '0'))
    .join('');

const linesOf = (text: string): string[] =>
  Array.from({ length: Math.ceil(text.length / PER_LINE) }, (_, i) =>
    text.slice(i * PER_LINE, (i + 1) * PER_LINE),
  );

/** The shared module of every ayah's word count, in mushaf order, from the generated pages. */
export const wordCountsModule = (pages: readonly MushafPage[]): string =>
  [
    '// Written by tools/mushaf (pnpm mushaf:generate): the word count of every ayah in mushaf order,',
    `// ${DIGITS} base-36 digits each, so a word key past its ayah's last word is refused.`,
    'export const AYAH_WORD_COUNTS = [',
    ...linesOf(packed(pages)).map((line) => `  '${line}',`),
    "].join('');",
    '',
  ].join('\n');
