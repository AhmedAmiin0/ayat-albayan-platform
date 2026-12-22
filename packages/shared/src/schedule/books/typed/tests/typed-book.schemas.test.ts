import { describe, expect, it } from 'vitest';
import { typedBookSchema } from '../typed-book.schemas';

// The files in docs/books/ themselves are parsed by the API's migration test, beside the seed.

const tiny = () => ({
  title: 'كتاب',
  author: 'مؤلف',
  died_hijri: 800,
  source_urls: ['https://example.org/a'],
  chapters: [
    { title: 'باب', verses: [{ n: 1, sadr: 'قَالَ الْإِمَامُ', ajuz: 'وَهُوَ الْعَالِمُ' }] },
  ],
});

describe('typed book files (docs/74 Phase 2)', () => {
  it('takes a small well-formed book', () => {
    expect(typedBookSchema.safeParse(tiny()).success).toBe(true);
  });

  it('refuses verse numbers that skip or do not start at 1', () => {
    const book = tiny();
    book.chapters[0]?.verses.push({ n: 3, sadr: 'أَ', ajuz: 'بَ' });
    expect(typedBookSchema.safeParse(book).success).toBe(false);
    const late = tiny();
    late.chapters = [{ title: 'باب', verses: [{ n: 2, sadr: 'أَ', ajuz: 'بَ' }] }];
    expect(typedBookSchema.safeParse(late).success).toBe(false);
  });

  it('refuses a tatweel, a text that is not NFC and a doubled space', () => {
    const cases = ['قَالَـ', 'قَالَ'.normalize('NFD').replace('ا', 'آ'.normalize('NFD')), 'قَالَ  هُوَ'];
    for (const sadr of cases) {
      const book = tiny();
      book.chapters = [{ title: 'باب', verses: [{ n: 1, sadr, ajuz: 'بَ' }] }];
      expect(typedBookSchema.safeParse(book).success).toBe(false);
    }
  });

  it('refuses a chapter with no verse and a book with no https source', () => {
    expect(typedBookSchema.safeParse({ ...tiny(), source_urls: [] }).success).toBe(false);
    const http = { ...tiny(), source_urls: ['http://example.org'] };
    expect(typedBookSchema.safeParse(http).success).toBe(false);
    const empty = { ...tiny(), chapters: [{ title: 'باب', verses: [] }] };
    expect(typedBookSchema.safeParse(empty).success).toBe(false);
  });
});
