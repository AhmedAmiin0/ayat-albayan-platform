import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ayahWordCount } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT, WORD_COUNTS_MODULE, wordCountsModule } from '../../output/index.ts';
import { ayahBlocks, bundle } from '../load.ts';

describe('ayah word counts', () => {
  it('the shared module is the one generated from the page files', () => {
    const committed = readFileSync(join(REPO_ROOT, WORD_COUNTS_MODULE), 'utf8');
    expect(committed).toBe(wordCountsModule(bundle.pages));
  });

  it('gives every ayah the word count of its page file', () => {
    expect(ayahBlocks).toHaveLength(6236);
    const wrong = ayahBlocks.filter(
      (b) => ayahWordCount({ surah: b.s, ayah: b.a }) !== b.w.length,
    );
    expect(wrong).toEqual([]);
  });
});
