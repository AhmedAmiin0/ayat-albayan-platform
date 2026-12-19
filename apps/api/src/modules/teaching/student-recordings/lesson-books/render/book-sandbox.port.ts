import type { BookPageImages } from '@/modules/messaging/inbox';

/** Where a book's PDF is parsed: ayat-pdf (docs/09 «PDF sandbox»), never the API's process. */
export interface BookSandbox {
  /** Is there a sandbox to ask now (its socket)? */
  ready: () => Promise<boolean>;
  /** The page count; 0 = locked or broken. */
  info: (pdf: Uint8Array) => Promise<number>;
  page: (pdf: Uint8Array, page: number) => Promise<BookPageImages>;
}

export const BOOK_SANDBOX = Symbol('BOOK_SANDBOX');
