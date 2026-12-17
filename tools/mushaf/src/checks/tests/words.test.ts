import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { sha256Hex } from '../../source/index.ts';
import { wordList } from '../load.ts';

const golden = z
  .record(z.string(), z.string())
  .parse(JSON.parse(readFileSync(new URL('../word-keys.golden.json', import.meta.url), 'utf8')));
const words = new Map(wordList);
const JOINED = ['15:7:1', '27:20:4', '36:22:1'];

/** sha256 of every `key\tword` line in mushaf order: any change to a key or a word fails here. */
const WORD_LIST_SHA256 = 'f8e9f117ba29e419785db1a1b39e25d04a199fc853d44329c0e55dd0dc6ea48e';

describe('word keys', () => {
  it('counts 77430 words, as the word dataset does', () => {
    expect(wordList).toHaveLength(77430);
  });

  it('holds the three joined words, and no other word with a space', () => {
    for (const key of JOINED) {
      expect(words.get(key), key).toBe(golden[key]);
      expect(words.get(key)?.split(' '), key).toHaveLength(2);
    }
    expect(wordList.filter(([, w]) => w.includes(' ')).map(([k]) => k)).toEqual(JOINED);
  });

  it('keeps the hand-picked keys on the same words', () => {
    expect(Object.keys(golden).length).toBeGreaterThanOrEqual(38);
    expect(Object.fromEntries(Object.keys(golden).map((k) => [k, words.get(k)]))).toEqual(golden);
  });

  it('keeps every key and word', () => {
    expect(sha256Hex(Buffer.from(wordList.map(([k, w]) => `${k}\t${w}`).join('\n')))).toBe(
      WORD_LIST_SHA256,
    );
  });
});
