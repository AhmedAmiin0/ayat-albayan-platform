import type { MarkKind, TypedBook, TypedPageItem } from '@ab/shared';

/** One page of a typed book as the room shows it. */
export interface TypedPageView {
  items: TypedPageItem[];
  count: number;
  /** The last page ends with the book's credit and sources. */
  last: boolean;
}

/** The t.bookRoom.typed strings of the credit and source line. */
export interface SourceWords {
  credit: string;
  source: string;
  sourceSeparator: string;
}

/** A word's marks: the whole word's kinds, then each marked letter. */
export interface WordMarks {
  kinds: MarkKind[];
  letters: { l: number; k: MarkKind }[];
}

/** The typed page on screen while its text loads. */
export interface TypedPageRead {
  book: TypedBook | null;
  view: TypedPageView | null;
  failed: boolean;
  retry: () => void;
}

/** A piece of a word: a marked letter with its kind, or unmarked text (k null). */
export interface LetterRun {
  text: string;
  k: MarkKind | null;
}
