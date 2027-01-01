import type { TypedBook } from './typed-book.schemas';
import type { TypedPageItem } from './typed.types';

/** Verses on one page of a typed book (docs/74 Phase 2 leaves N to the builder). */
export const TYPED_VERSES_PER_PAGE = 8;

type Page = TypedPageItem[];

const versesOn = (page: Page): number => page.filter((i) => i.k === 'verse').length;

/** The page to write on: the last one, or a new one when `full` says so. */
function pageFor(pages: Page[], full: (page: Page) => boolean): Page {
  const last = pages.at(-1);
  if (last !== undefined && !full(last)) return last;
  const fresh: Page = [];
  pages.push(fresh);
  return fresh;
}

/**
 * A typed book cut into pages of at most `perPage` verses, headings inline. A heading goes on a
 * page only when its first verse fits there too, so no page ends on a heading. Pure: the same
 * text always gives the same pages, so teacher and student agree on every page number.
 */
export function typedPages(book: TypedBook, perPage = TYPED_VERSES_PER_PAGE): Page[] {
  if (!Number.isInteger(perPage) || perPage < 1) throw new RangeError('typed_per_page');
  const full = (page: Page) => versesOn(page) >= perPage;
  const pages: Page[] = [];
  book.chapters.forEach((chapter, i) => {
    pageFor(pages, full).push({ k: 'heading', chapter: i, title: chapter.title });
    chapter.verses.forEach((v) => pageFor(pages, full).push({ k: 'verse', ...v }));
  });
  return pages;
}

/** The 1-based page holding verse `n`; null when no page does. */
export function pageOfVerse(pages: readonly Page[], n: number): number | null {
  const at = pages.findIndex((page) => page.some((i) => i.k === 'verse' && i.n === n));
  return at < 0 ? null : at + 1;
}
