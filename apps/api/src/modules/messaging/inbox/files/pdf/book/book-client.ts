import { z } from 'zod';
import { askSandbox, parse } from '@/modules/messaging/inbox/files/pdf/pdf-client';
import type { BookPageImages, BookSandboxOpts } from './book.types';

// The render job's side of the book calls (docs/74): the PDF goes to ayat-pdf over its socket and
// pages come back; this process never runs poppler. Its errors are pdf-client's: 'unavailable'
// and 'busy' are worth a retry, 'failed' is the file.

/** Up to 60 MiB in, two renders, and a chat preview's run that may be ahead in the queue. */
const BOOK_TIMEOUT_MS = 120_000;

const infoAnswer = z.object({ pages: z.int().min(0) });
const pageAnswer = z.object({
  jpg: z.base64(),
  thumb: z.base64(),
  w: z.int().min(1),
  h: z.int().min(1),
});

const sandboxOf = (opts: BookSandboxOpts) => ({
  ...opts,
  timeoutMs: opts.timeoutMs ?? BOOK_TIMEOUT_MS,
});

/** The page count; 0 = locked or broken. */
export async function askBookInfo(bytes: Uint8Array, opts: BookSandboxOpts = {}): Promise<number> {
  const answer = await askSandbox({ path: '/book-info', bytes, opts: sandboxOf(opts) });
  return parse(infoAnswer, answer).pages;
}

const decode = (b64: string): Uint8Array => new Uint8Array(Buffer.from(b64, 'base64'));

/** Page `page` and its thumbnail, with the page's size. */
export async function askBookPage(
  bytes: Uint8Array,
  input: { page: number } & BookSandboxOpts,
): Promise<BookPageImages> {
  const { page, ...opts } = input;
  const answer = await askSandbox({
    path: `/book-page?page=${page}`,
    bytes,
    opts: sandboxOf(opts),
  });
  const p = parse(pageAnswer, answer);
  return { jpg: decode(p.jpg), thumb: decode(p.thumb), w: p.w, h: p.h };
}
