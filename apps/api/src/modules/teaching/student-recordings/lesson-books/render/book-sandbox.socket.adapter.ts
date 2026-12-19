import { Injectable } from '@nestjs/common';
import { askBookInfo, askBookPage, sandboxReady } from '@/modules/messaging/inbox';
import type { BookSandbox } from './book-sandbox.port';

/** ayat-pdf over its unix socket; a PdfToolError says why a call did not answer. */
@Injectable()
export class SocketBookSandbox implements BookSandbox {
  ready(): Promise<boolean> {
    return sandboxReady();
  }

  info(pdf: Uint8Array): Promise<number> {
    return askBookInfo(pdf);
  }

  page(pdf: Uint8Array, page: number): ReturnType<BookSandbox['page']> {
    return askBookPage(pdf, { page });
  }
}
