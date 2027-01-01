import { Injectable } from '@nestjs/common';
import { askBookAt, askBookOpen, sandboxReady } from '@/modules/messaging/inbox';
import type { BookSandbox } from './book-sandbox.port';

/** ayat-pdf over its unix socket; a PdfToolError says why a call did not answer. */
@Injectable()
export class SocketBookSandbox implements BookSandbox {
  ready(): Promise<boolean> {
    return sandboxReady();
  }

  open(pdf: Uint8Array, version: string): Promise<number> {
    return askBookOpen(pdf, { version });
  }

  page(version: string, page: number): ReturnType<BookSandbox['page']> {
    return askBookAt({ version, page });
  }
}
