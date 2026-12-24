import { bookManifestSchema, type BookPageSize } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { ar } from '@/common/infra/i18n/server-text';
import { BUCKETS } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { PdfToolError } from '@/modules/messaging/inbox';
import { bookFiles, bookRoot } from '@/modules/teaching/student-recordings/lesson-books/store';
import { BOOK_SANDBOX, type BookSandbox } from './book-sandbox.port';
import type { RenderClaim, RenderInput, RenderOutcome } from './render.types';

const BUCKET = BUCKETS.lessonBooks;
type Reason = keyof typeof ar.bookApi.failure;

/** Ends the render as failed, with the admin's reason (read when it is written). */
class BookFailed extends Error {
  constructor(readonly reason: Reason) {
    super(`book render failed: ${reason}`);
  }
}

const fail = (reason: Reason): never => {
  throw new BookFailed(reason);
};

/**
 * The sandbox took the call but did not finish it: a page poppler refused, a poppler or sandbox
 * killed for memory, a reset socket, a timeout. Not proof the file is locked (pdfinfo's 0 pages
 * is), and not retried by itself either: a file that kills the sandbox would do it every minute.
 */
const asUnreadable = (e: unknown): never => {
  throw e instanceof PdfToolError && e.reason === 'failed' ? new BookFailed('unreadable') : e;
};

/** A worker shutting down (a deploy) stops between pages; the job releases the claim. */
const stillRunning = (stopping: () => boolean): void => {
  if (stopping()) throw new Error('stopping: the book stays queued for the next worker');
};

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/**
 * One book version to pages (docs/74): the stored PDF checked against its version (sha256), its
 * page count from ayat-pdf, then each page and thumbnail rendered one at a time and stored under
 * <id>/<version>, then manifest.json with each page's size. Rendering again writes the same keys.
 */
@Injectable()
export class BookRenderer {
  constructor(
    @Inject(StorageService) private readonly storage: StorageService,
    @Inject(BOOK_SANDBOX) private readonly sandbox: BookSandbox,
  ) {}

  async render(input: RenderInput): Promise<RenderOutcome> {
    try {
      return await this.pages(input);
    } catch (e) {
      if (!(e instanceof BookFailed)) throw e;
      return { status: 'failed', reason: ar.bookApi.failure[e.reason] };
    }
  }

  private async pages({ claim, maxPages, stopping }: RenderInput): Promise<RenderOutcome> {
    const count = await this.open(claim);
    if (count === 0) fail('locked');
    if (count > maxPages) fail('tooManyPages');
    const root = bookRoot(claim.id, claim.version);
    const sizes: BookPageSize[] = [];
    for (let page = 1; page <= count; page += 1) {
      stillRunning(stopping);
      sizes.push(await this.page({ version: claim.version, root, page }));
    }
    const manifest = bookManifestSchema.parse({ v: 1, version: claim.version, pages: sizes });
    const body = new TextEncoder().encode(JSON.stringify(manifest));
    await this.put({ path: bookFiles(root).manifest, body, contentType: 'application/json' });
    return { status: 'ready', pageCount: count, filesPath: this.storage.storedPathFor(root) };
  }

  /**
   * The PDF read once and sent to the sandbox once, which keeps it on disk: this process holds it
   * only until the sandbox has it, never while the pages render.
   */
  private async open(claim: RenderClaim): Promise<number> {
    const pdf = await this.source(claim);
    return this.sandbox.open(pdf, claim.version).catch(asUnreadable);
  }

  private async source(claim: RenderClaim): Promise<Uint8Array> {
    const ref = { bucket: BUCKET, path: claim.sourcePath };
    const pdf = (await this.storage.download(ref)) ?? fail('missing');
    if (sha256(pdf) !== claim.version) fail('mismatch');
    return pdf;
  }

  /** One page at a time: a 400-page book never holds more than one page's images. */
  private async page(input: {
    version: string;
    root: string;
    page: number;
  }): Promise<BookPageSize> {
    const img = await this.sandbox.page(input.version, input.page).catch(asUnreadable);
    const files = bookFiles(input.root);
    const jpeg = 'image/jpeg';
    await this.put({ path: files.page(input.page), body: img.jpg, contentType: jpeg });
    await this.put({ path: files.thumb(input.page), body: img.thumb, contentType: jpeg });
    return { w: img.w, h: img.h };
  }

  private put(o: { path: string; body: Uint8Array; contentType: string }): Promise<string> {
    return this.storage.upload({ bucket: BUCKET, ...o });
  }
}
