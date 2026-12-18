import type { BookMessage, MarkKind } from '@ab/shared';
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

/** Where one participant points; `lead` is set when a leader sent it. */
export interface BookPointer {
  p: number;
  x: number;
  y: number;
  lead: boolean;
}

export interface BookState {
  book: OpenBook | null;
  /** The leader's page; everyone follows it. */
  page: number;
  /** The leader lets students point and mark. */
  studentPerm: boolean;
  /** Every ring of the lesson, by mark id, on whichever book it was put. */
  marks: Readonly<Record<string, BookMark>>;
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
