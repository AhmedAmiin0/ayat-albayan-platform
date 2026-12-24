import type { BookPageImages } from '@/modules/messaging/inbox';

/** Where a book's PDF is parsed: ayat-pdf (docs/09 «PDF sandbox»), never the API's process. */
export interface BookSandbox {
  /** Is there a sandbox to ask now (its socket)? */
  ready: () => Promise<boolean>;
  /** Sends the book once (kept by the sandbox, checked against `version`); 0 = locked or broken. */
  open: (pdf: Uint8Array, version: string) => Promise<number>;
  /** A page of the book the sandbox keeps; PdfToolError('unavailable') once it no longer does. */
  page: (version: string, page: number) => Promise<BookPageImages>;
}

export const BOOK_SANDBOX = Symbol('BOOK_SANDBOX');
