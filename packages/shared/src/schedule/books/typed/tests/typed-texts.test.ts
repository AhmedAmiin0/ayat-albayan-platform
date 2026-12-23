import { describe, expect, it } from 'vitest';
import { textKey, typedTextsOf } from '../typed-texts';

const ID = 'a7b10000-0000-4000-8000-000000000001';
const V1 = 'a'.repeat(64);
const V2 = 'b'.repeat(64);
const book = {
  title: 'ك',
  author: 'م',
  died_hijri: 800,
  source_urls: ['https://a.org'],
  chapters: [{ title: 'باب', verses: [{ n: 1, sadr: 'أَ', ajuz: 'بَ' }] }],
};

describe('stored typed texts by book and version (docs/74 Phase 2)', () => {
  it('keeps only the wanted versions', () => {
    const rows = [
      { book_id: ID, version: V1, body: book },
      { book_id: ID, version: V2, body: book },
    ];
    const texts = typedTextsOf(rows, new Set([textKey({ bookId: ID, version: V1 })]));
    expect([...texts.keys()]).toEqual([`${ID}:${V1}`]);
  });

  it('leaves out a stored body the contract no longer takes, instead of failing all', () => {
    const rows = [
      { book_id: ID, version: V1, body: { chapters: 'x' } },
      { book_id: ID, version: V2, body: book },
    ];
    const wanted = new Set([`${ID}:${V1}`, `${ID}:${V2}`]);
    expect([...typedTextsOf(rows, wanted).keys()]).toEqual([`${ID}:${V2}`]);
  });
});
