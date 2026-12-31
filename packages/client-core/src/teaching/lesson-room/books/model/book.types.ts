import type { BandColor, BookMessage, MarkKind } from '@ab/shared';
import type { MushafSender } from '../../mushaf';

/** Who sent a message: the LiveKit identity and the role from the token, never the payload. */
export type BookSender = MushafSender;

export interface BookInput {
  msg: BookMessage;
  from: BookSender;
}

/** The book on the shared stage: a page key holds its version, so a page never changes. */
export interface OpenBook {
  id: string;
  version: string;
  /** A typed book (docs/74 Phase 2): its pages are verses, not images. */
  typed?: true;
}

/** A ring on a page, 0–1 from the image's left and top edges; `b`/`v` the book it was put on. */
export interface BookMark {
  b: string;
  v: string;
  p: number;
  x: number;
  y: number;
  k: MarkKind;
}

/** A band's top-left corner and size, 0–1 of the page image. */
export interface BandBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A highlighter band on a page; `b`/`v` the book it was drawn on (docs/78 Part 1). */
export interface BookBand extends BandBox {
  b: string;
  v: string;
  p: number;
  c: BandColor;
}

/**
 * A word of a typed book marked on page `p`: verse `n`, half `h`, word `w` and letter `l` (null:
 * the whole word); `b`/`v` the book and version it was put on (docs/74 Phase 2).
 */
export interface BookWord {
  b: string;
  v: string;
  p: number;
  n: number;
  h: 0 | 1;
  w: number;
  l: number | null;
  k: MarkKind;
}

/** Where one participant points; `lead` is set when a leader sent it. */
export interface BookPointer {
  p: number;
  x: number;
  y: number;
  lead: boolean;
}

/** A book taken off the stage and the page it was on. */
export interface LastBook {
  book: OpenBook;
  page: number;
}

export interface BookState {
  book: OpenBook | null;
  /** The book closed last, to show it again where it was: local, never sent (docs/82 §4). */
  last: LastBook | null;
  /** The leader's page; everyone follows it. */
  page: number;
  /** The leader lets students point and mark. */
  studentPerm: boolean;
  /** Every ring of the lesson, by mark id, on whichever book it was put. */
  marks: Readonly<Record<string, BookMark>>;
  /** Every highlighter band of the lesson, by band id. */
  bands: Readonly<Record<string, BookBand>>;
  /** Every typed book word mark of the lesson, by mark id. */
  words: Readonly<Record<string, BookWord>>;
  pointers: Readonly<Record<string, BookPointer>>;
  /** The teacher's own one-line notes by mark id: never sent, saved with the marks. */
  notes: Readonly<Record<string, string>>;
}

/** A spot on the page in page units (0–1) or in CSS pixels on the rendered image. */
export interface PagePoint {
  x: number;
  y: number;
}

/** The rendered image's size in CSS pixels. */
export interface PageBox {
  w: number;
  h: number;
}

/** A ring on the page on screen, as the page view draws it. */
export interface PageRing {
  id: string;
  x: number;
  y: number;
  k: MarkKind;
}

/** A band on the page on screen, as the page view draws it. */
export interface PageBand extends BandBox {
  id: string;
  c: BandColor;
}

/** What the eraser takes away: a band or a ring. */
export interface EraseTarget {
  t: 'unhl' | 'unmark';
  id: string;
}
