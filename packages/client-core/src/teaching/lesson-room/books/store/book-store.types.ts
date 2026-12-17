import type { BookMessage, MarkKind } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { ChannelStore } from '../../mushaf';
import type { BookSender, BookState, OpenBook, PageBox, PagePoint } from '../model';

export type BookSink = (msg: BookMessage) => void;

/** A ring to put on the open book: its page, its spot in page units and its kind. */
export interface MarkAt extends PagePoint {
  p: number;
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
  /** Leader: shares `book` on `page` (the first by default). */
  open(book: OpenBook, page?: number): void;
  close(): void;
  /** Leader: turns everyone's page. */
  goto(page: number): void;
  /** Leader: the next page (the page view stops at the last one). */
  next(): void;
  prev(): void;
  setStudentPerm(on: boolean): void;
  /** Puts a ring; its id, or null when this viewer may not mark now. */
  mark(at: MarkAt): string | null;
  unmark(id: string): void;
  /** The eraser: the nearest ring within reach of the tap on the rendered image. */
  erase(at: PagePoint, box: PageBox): void;
  point(at: PointAt): void;
  /** Local only: the teacher's one-line note on a ring; empty removes it. */
  setNote(id: string, text: string): void;
}
