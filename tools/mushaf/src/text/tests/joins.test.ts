import { describe, expect, it } from 'vitest';
import { JOINED_WORDS, joinPairs } from '../index.ts';

describe('joinPairs', () => {
  it('joins the three pairs the word dataset writes as one word, keeping the space', () => {
    expect(joinPairs({ s: 15, a: 7, tokens: ['لَّوْ', 'مَا', 'تَأْتِينَا'] })).toEqual(['لَّوْ مَا', 'تَأْتِينَا']);
    const at4 = ['a', 'b', 'c', 'مَا', 'لِىَ', 'لَآ'];
    expect(joinPairs({ s: 27, a: 20, tokens: at4 })).toEqual(['a', 'b', 'c', 'مَا لِىَ', 'لَآ']);
    const at1 = ['وَمَا', 'لِىَ', 'y'];
    expect(joinPairs({ s: 36, a: 22, tokens: at1 })).toEqual(['وَمَا لِىَ', 'y']);
  });

  it('lists exactly those three ayahs', () => {
    expect([...JOINED_WORDS]).toEqual([
      ['15:7', 1],
      ['27:20', 4],
      ['36:22', 1],
    ]);
  });

  it('leaves every other ayah as it is', () => {
    expect(joinPairs({ s: 15, a: 8, tokens: ['مَا', 'نُنَزِّلُ'] })).toEqual(['مَا', 'نُنَزِّلُ']);
  });

  it('fails when a listed ayah has no word to join with', () => {
    expect(() => joinPairs({ s: 36, a: 22, tokens: ['وَمَا'] })).toThrow(/36:22/);
  });
});
