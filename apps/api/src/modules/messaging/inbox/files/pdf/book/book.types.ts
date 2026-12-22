import type { PdfRun } from '@/modules/messaging/inbox/files/pdf/pdf-render';

/** The sandbox's book calls (docs/74 «PDF to pages»), beside the chat preview's two. */
export type BookOp =
  | { op: 'book-info' }
  | { op: 'book-page'; page: number }
  | { op: 'book-open'; version: string }
  | { op: 'book-at'; version: string; page: number };

/** One book page as the render job stores it: the page, its thumbnail and the page's size. */
export interface BookPageImages {
  jpg: Uint8Array;
  thumb: Uint8Array;
  w: number;
  h: number;
}

export interface BookPageRun {
  page: number;
  /** poppler itself in ayat-pdf; a fake in tests. */
  run?: PdfRun;
}

/** A socket path and a shorter wait in tests. */
export interface BookSandboxOpts {
  socket?: string;
  timeoutMs?: number;
}

/** How a stored body ended: kept, not the version's bytes, over the cap, or cut off. */
export type StoreResult = 'stored' | 'mismatch' | 'too_large' | 'cut';

export interface StoreBook {
  version: string;
  max: number;
  /** ayat-pdf's /tmp/book; a temp folder in tests. */
  dir?: string;
}

/** The book calls that carry the PDF in their body. */
export type BodyBookOp = Extract<BookOp, { op: 'book-info' | 'book-page' }>;

/** A book call's status and JSON body, for the calls that are not a plain 200. */
export interface BookReply {
  status: number;
  body: unknown;
}

/** A page as the sandbox answers it: the JPEGs as base64. */
export interface BookPageAnswer {
  jpg: string;
  thumb: string;
  w: number;
  h: number;
}
