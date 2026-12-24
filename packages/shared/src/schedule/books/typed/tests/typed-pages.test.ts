import { describe, expect, it } from 'vitest';
import type { TypedBook } from '../typed-book.schemas';
import { pageOfVerse, typedPages } from '../typed-pages';
import type { TypedPageItem } from '../typed.types';

const verse = (n: number) => ({ n, sadr: `صَدْرُ ${n}`, ajuz: `عَجُزُ ${n}` });

/** A book of chapters with these verse counts, numbered on from 1. */
function bookOf(counts: number[]): TypedBook {
  let n = 0;
  const chapters = counts.map((count, i) => ({
    title: `باب ${i + 1}`,
    verses: Array.from({ length: count }, () => verse((n += 1))),
  }));
  return { title: 'ك', author: 'م', died_hijri: 800, source_urls: ['https://a.org'], chapters };
}

const versesOn = (page: TypedPageItem[]): number => page.filter((i) => i.k === 'verse').length;

describe('typed book pages (docs/74 Phase 2)', () => {
  it('puts at most N verses on a page, headings inline', () => {
    const pages = typedPages(bookOf([5, 11, 1, 6]), 8);
    expect(pages.every((p) => versesOn(p) <= 8)).toBe(true);
    expect(pages.flat().filter((i) => i.k === 'verse')).toHaveLength(23);
    expect(pages[0]?.[0]).toEqual({ k: 'heading', chapter: 0, title: 'باب 1' });
  });

  it('never ends a page on a heading, even before a one-verse chapter', () => {
    for (const counts of [
      [8, 1, 8],
      [7, 1, 1, 9],
      [3, 5, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ]) {
      for (const page of typedPages(bookOf(counts), 8)) {
        expect(page.at(-1)?.k).toBe('verse');
      }
    }
  });

  it('starts a new page for a heading when the page is full', () => {
    const pages = typedPages(bookOf([8, 2]), 8);
    expect(pages).toHaveLength(2);
    expect(pages[1]?.[0]).toMatchObject({ k: 'heading', title: 'باب 2' });
  });

  it('keeps every verse once and in order', () => {
    const ns = typedPages(bookOf([5, 11, 1, 6, 6, 5, 7, 6, 10, 4]), 8)
      .flat()
      .flatMap((i) => (i.k === 'verse' ? [i.n] : []));
    expect(ns).toEqual(Array.from({ length: 61 }, (_, i) => i + 1));
  });

  it('gives the same pages for the same text, so teacher and student agree', () => {
    const book = bookOf([3, 9, 2]);
    expect(typedPages(book, 8)).toEqual(
      typedPages(JSON.parse(JSON.stringify(book)) as TypedBook, 8),
    );
  });

  it('finds the page of a verse, and null for one the book does not hold', () => {
    const pages = typedPages(bookOf([8, 2]), 8);
    expect(pageOfVerse(pages, 1)).toBe(1);
    expect(pageOfVerse(pages, 9)).toBe(2);
    expect(pageOfVerse(pages, 11)).toBeNull();
  });

  it('refuses a page size below one verse', () => {
    expect(() => typedPages(bookOf([2]), 0)).toThrow();
  });
});
