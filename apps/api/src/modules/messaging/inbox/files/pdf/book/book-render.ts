import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  pdfPageCount,
  PdfToolError,
  spawnPoppler,
  withPdf,
  type PdfRun,
} from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { BOOK_PAGE_PX, BOOK_THUMB_PX, bookPageArgs, bookPagesOf, jpegSize } from './book-args';
import type { BookOp, BookPageImages, BookPageRun } from './book.types';

// ayat-pdf's book calls (docs/74): poppler under pdf-render's chain (nice, choom, prlimit,
// SIGKILL timeouts, a temp folder removed afterwards), one page per call.

/** pdfinfo's page count; 0 = locked or broken, which never renders. */
export const bookPageCount = (bytes: Uint8Array, run: PdfRun = spawnPoppler): Promise<number> =>
  pdfPageCount(bytes, run, bookPagesOf);

const failed = (): never => {
  throw new PdfToolError('failed');
};

async function toppm(run: PdfRun, input: Parameters<typeof bookPageArgs>[0]): Promise<Uint8Array> {
  const r = await run('pdftoppm', bookPageArgs(input));
  if (r.code !== 0) failed();
  return new Uint8Array(await readFile(`${input.out}.jpg`).catch(failed));
}

/** One page at 1280 px and its 320 px thumbnail; PdfToolError('failed') when either fails. */
export function renderBookPage(bytes: Uint8Array, call: BookPageRun): Promise<BookPageImages> {
  const run = call.run ?? spawnPoppler;
  return withPdf(bytes, async (pdf, dir) => {
    const page = { pdf, page: call.page };
    const jpg = await toppm(run, { ...page, out: join(dir, 'page'), width: BOOK_PAGE_PX });
    const thumb = await toppm(run, { ...page, out: join(dir, 'thumb'), width: BOOK_THUMB_PX });
    const size = jpegSize(jpg) ?? failed();
    return { jpg, thumb, ...size };
  });
}

const b64 = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64');

/** The sandbox's answer to a book call (JSON, images as base64). */
export async function runBookOp(op: BookOp, bytes: Uint8Array): Promise<unknown> {
  if (op.op === 'book-info') return { pages: await bookPageCount(bytes) };
  const p = await renderBookPage(bytes, { page: op.page });
  return { jpg: b64(p.jpg), thumb: b64(p.thumb), w: p.w, h: p.h };
}
