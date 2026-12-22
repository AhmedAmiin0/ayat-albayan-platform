import { describe, expect, it } from 'vitest';
import type { TypedBook } from '../typed-book.schemas';
import { baseLetterCount, letterParts, locatorWord, wordsOf } from '../typed-locator';

const book: TypedBook = {
  title: 'تحفة الأطفال',
  author: 'م',
  died_hijri: 1198,
  source_urls: ['https://a.org'],
  chapters: [
    { title: 'باب', verses: [{ n: 1, sadr: 'يَقُولُ رَاجِي', ajuz: 'دَوْمًا سُلَيْمَانُ' }] },
    { title: 'باب ٢', verses: [{ n: 2, sadr: 'وَكَرِّرَنَّهْ', ajuz: 'الْحَمْدُ لِلَّهِ' }] },
  ],
};

describe('word and letter locator (docs/74 Phase 2)', () => {
  it('splits a half into its words', () => {
    expect(wordsOf('يَقُولُ رَاجِي')).toEqual(['يَقُولُ', 'رَاجِي']);
  });

  it('reads the word of a locator from its own version', () => {
    expect(locatorWord(book, { n: 1, h: 0, w: 1 })).toBe('رَاجِي');
    expect(locatorWord(book, { n: 2, h: 1, w: 0 })).toBe('الْحَمْدُ');
  });

  it('answers null for a verse, half or word the book does not hold', () => {
    expect(locatorWord(book, { n: 3, h: 0, w: 0 })).toBeNull();
    expect(locatorWord(book, { n: 1, h: 0, w: 2 })).toBeNull();
  });

  it('counts base letters only, never tashkeel', () => {
    expect(baseLetterCount('كَرِّرَنَّهْ')).toBe(5);
    expect(baseLetterCount('الْحَمْدُ')).toBe(5);
  });

  it('cuts a word around one base letter, the letter keeping its marks', () => {
    expect(letterParts('كَرِّرَنَّهْ', 1)).toEqual({ before: 'كَ', letter: 'رِّ', after: 'رَنَّهْ' });
    expect(letterParts('كَرِّرَنَّهْ', 0)).toEqual({ before: '', letter: 'كَ', after: 'رِّرَنَّهْ' });
    expect(letterParts('كَرِّرَنَّهْ', 4)).toEqual({ before: 'كَرِّرَنَّ', letter: 'هْ', after: '' });
  });

  it('round-trips every letter: the parts join back into the word', () => {
    const word = 'سُلَيْمَانُ';
    for (let l = 0; l < baseLetterCount(word); l += 1) {
      const parts = letterParts(word, l);
      expect(parts === null ? null : parts.before + parts.letter + parts.after).toBe(word);
    }
  });

  it('answers null for a letter past the word', () => {
    expect(letterParts('رَاجِي', 4)).toBeNull();
  });
});
