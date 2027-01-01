import type { BandColor, BookMessage, MarkKind, WordLocator } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { ChannelStore } from '../../mushaf';
import type { BandBox, BookSender, BookState, OpenBook, PageBox, PagePoint } from '../model';

export type BookSink = (msg: BookMessage) => void;

/** A ring to put on the open book: its page, its spot in page units and its kind. */
export interface MarkAt extends PagePoint {
  p: number;
  k: MarkKind;
}

/** A band to draw on the open book: its page, box in page units and colour. */
export interface BandAt extends BandBox {
  p: number;
  c: BandColor;
}

/** A typed book word to mark on the page on screen, optionally one letter (docs/74 Phase 2). */
export interface WordAt extends WordLocator {
  l?: number;
  k: MarkKind;
}

/** A pointer on the open book's page. */
export interface PointAt extends PagePoint {
  p: number;
}

/**
 * One room's shared book for one viewer. An action applies locally first (only what this
 * viewer's role may do) and then goes out through `onSend`.
 */
export interface BookStore extends ChannelStore<BookMessage> {
  readonly me: BookSender;
  readonly state: StoreApi<BookState>;
  /**
   * Leader: shares `book` on `page` (the first by default), then the marks this leader holds on
   * it; a typed book says so.
   */
  open(book: OpenBook, page?: number): void;
  close(): void;
  /** Local only: the last book is not shown again (the Quran was chosen, or it was refused). */
  forgetLast(): void;
  /** Leader: turns everyone's page. */
  goto(page: number): void;
  /** Leader: the next page (the page view stops at the last one). */
  next(): void;
  prev(): void;
  setStudentPerm(on: boolean): void;
  /** Puts a ring; its id, or null when this viewer may not mark now. */
  mark(at: MarkAt): string | null;
  unmark(id: string): void;
  /** Marks a word of the open typed book; its id, or null when this viewer may not mark now. */
  markWord(at: WordAt): string | null;
  /** The eraser on a word: takes away its newest mark. */
  eraseWord(at: WordLocator): void;
  /** Draws a band; its id, or null when this viewer may not draw now. */
  highlight(at: BandAt): string | null;
  unhighlight(id: string): void;
  /** The eraser: the band under the tap, else the nearest ring within reach. */
  erase(at: PagePoint, box: PageBox): void;
  point(at: PointAt): void;
  /** Local only: the teacher's one-line note on a ring; empty removes it. */
  setNote(id: string, text: string): void;
}
