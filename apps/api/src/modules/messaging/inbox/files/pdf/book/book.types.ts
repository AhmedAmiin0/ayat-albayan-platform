import type { PdfRun } from '@/modules/messaging/inbox/files/pdf/pdf-render';

/** The sandbox's book calls (docs/74 «PDF to pages»), beside the chat preview's two. */
export type BookOp = { op: 'book-info' } | { op: 'book-page'; page: number };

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
