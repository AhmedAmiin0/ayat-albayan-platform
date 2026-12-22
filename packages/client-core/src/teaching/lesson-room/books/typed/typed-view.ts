import { markKind, typedPages, type MarkKind, type TypedBook, type WordLocator } from '@ab/shared';
import { onOpenBook } from '../model/book-state';
import type { BookState } from '../model';
import type { SourceWords, TypedPageView, WordMarks } from './typed.types';

/** Page `page` of a typed book (1-based); a page past the book shows nothing. */
export function typedPageView(book: TypedBook, page: number): TypedPageView {
  const pages = typedPages(book);
  return { items: pages[page - 1] ?? [], count: pages.length, last: page === pages.length };
}

const fill = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/gu, (all, key: string) => values[key] ?? all);

/** The credit and source line every typed book ends with (docs/74 Phase 2). */
export const sourceLine = (
  book: TypedBook,
  words: SourceWords,
  num: (n: number) => string,
): { credit: string; source: string } => ({
  credit: fill(words.credit, { title: book.title, author: book.author, died: num(book.died_hijri) }),
  source: fill(words.source, { sources: book.source_urls.join(words.sourceSeparator) }),
});

const onWord = (state: BookState, at: WordLocator) =>
  Object.values(state.words).filter(
    (m) =>
      m.p === state.page && m.n === at.n && m.h === at.h && m.w === at.w && onOpenBook(state, m),
  );

/**
 * One word's marks on the page on screen as a string («mistake|2:tajweed»), so a word's
 * component re-renders only when its own marks change (docs/73's render budget).
 */
export const wordSignature = (state: BookState, at: WordLocator): string =>
  onWord(state, at)
    .map((m) => (m.l === null ? m.k : `${m.l}:${m.k}`))
    .join('|');

const isKind = (part: string): boolean => markKind.safeParse(part).success;

function letterOf(part: string): { l: number; k: MarkKind }[] {
  const [l, k] = part.split(':');
  const kind = markKind.safeParse(k);
  return kind.success ? [{ l: Number(l), k: kind.data }] : [];
}

/** A word's signature back into its whole-word kinds and its marked letters. */
export function wordMarksOf(signature: string): WordMarks {
  const parts = signature === '' ? [] : signature.split('|');
  return {
    kinds: parts.filter(isKind).map((p) => markKind.parse(p)),
    letters: parts.filter((p) => !isKind(p)).flatMap(letterOf),
  };
}
