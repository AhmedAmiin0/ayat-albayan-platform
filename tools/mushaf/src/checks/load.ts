import { join } from 'node:path';
import { buildBundle } from '../bundle/index.ts';
import { REPO_ROOT, SOURCE_DIR } from '../output/index.ts';
import { readSources } from '../source/index.ts';

export const SOURCE = join(REPO_ROOT, SOURCE_DIR);

export const sources = readSources(SOURCE);

export const bundle = buildBundle(sources);

export const ayahBlocks = bundle.pages.flatMap((page) =>
  page.b.flatMap((b) => (b.t === 'ayah' ? [{ ...b, page: page.p }] : [])),
);

/** `surah:ayah:word` → word, in mushaf order. */
export const wordList: [string, string][] = ayahBlocks.flatMap((b) =>
  b.w.map((w, i): [string, string] => [`${b.s}:${b.a}:${i + 1}`, w]),
);
