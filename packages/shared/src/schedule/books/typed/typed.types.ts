import type { TypedBook } from './typed-book.schemas';

/** One line of a typed book page: a chapter heading, or a verse with its two halves. */
export type TypedPageItem =
  | { k: 'heading'; chapter: number; title: string }
  | { k: 'verse'; n: number; sadr: string; ajuz: string };

/** A word of a typed book: verse `n`, half `h` (0 sadr, 1 ajuz), word index `w` from 0. */
export interface WordLocator {
  n: number;
  h: 0 | 1;
  w: number;
}

/** A word cut around one of its base letters, the letter with its own tashkeel. */
export interface LetterParts {
  before: string;
  letter: string;
  after: string;
}

/** The ar.json bookReport strings a typed book's report line is written with. */
export interface VerseLineText {
  verse: string;
  letter: string;
  kindLine: string;
  halves: { sadr: string; ajuz: string };
  kinds: { mistake: string; tajweed: string; note: string };
  note: string;
  separator: string;
}

/** One version of a typed book. */
export interface BookTextRef {
  bookId: string;
  version: string;
}

/** Typed book texts by `<bookId>:<version>` (textKey). */
export type TypedTexts = ReadonlyMap<string, TypedBook>;
