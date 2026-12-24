import { BOOK_MAX_PAGES_CEILING, type BookPageSize } from '@ab/shared';
import { pdfinfoPages } from '@/modules/messaging/inbox/files/pdf/pdf-pages';
import type { BookOp } from './book.types';

// The pure part of a book's render in ayat-pdf: the requests it takes, poppler's flags and outputs.

/** A page is 1280 px wide (docs/74), its thumbnail 320 px; the height follows the page. */
export const BOOK_PAGE_PX = 1280;
export const BOOK_THUMB_PX = 320;
const QUALITY = 80;

/**
 * pdftoppm on one page into <out>.jpg (-singlefile: no page number in the name). The smoke render
 * in apps/api/Dockerfile runs these same flags: change both together.
 */
export function bookPageArgs(input: {
  pdf: string;
  out: string;
  page: number;
  width: number;
}): string[] {
  const page = String(input.page);
  const scale = ['-scale-to-x', String(input.width), '-scale-to-y', '-1'];
  const range = ['-f', page, '-l', page, '-singlefile'];
  return ['-jpeg', '-jpegopt', `quality=${QUALITY}`, ...scale, ...range, input.pdf, input.out];
}

/**
 * The page count, 0 when the file is encrypted (pdftoppm would render an owner-locked file, but a
 * locked book is refused). The last Encrypted line: the file's own strings come before poppler's.
 */
export function bookPagesOf(stdout: string): number {
  const locked = [...stdout.matchAll(/^Encrypted:\s+(\S+)/gm)].at(-1)?.[1] === 'yes';
  return locked ? 0 : pdfinfoPages(stdout);
}

const pageParam = (s: string | null): number | null => {
  const n = s !== null && /^\d{1,4}$/.test(s) ? Number(s) : 0;
  return n >= 1 && n <= BOOK_MAX_PAGES_CEILING ? n : null;
};

const pageOp = (page: number | null): BookOp | null =>
  page === null ? null : { op: 'book-page', page };

const VERSION = /^[0-9a-f]{64}$/;
const versionParam = (s: string | null): string | null =>
  s !== null && VERSION.test(s) ? s : null;

const openOp = (version: string | null): BookOp | null =>
  version === null ? null : { op: 'book-open', version };

const atOp = (version: string | null, page: number | null): BookOp | null =>
  version === null || page === null ? null : { op: 'book-at', version, page };

/**
 * POST /book-info, /book-page?page=n (the PDF in each body), /book-open?v=<sha256> (the PDF once,
 * kept on disk) or /book-at?page=n&v=<sha256> (no body: a page of the kept book); else null.
 */
export function parseBookOp(u: URL): BookOp | null {
  const page = () => pageParam(u.searchParams.get('page'));
  const version = () => versionParam(u.searchParams.get('v'));
  const ops = new Map<string, () => BookOp | null>([
    ['/book-info?', () => ({ op: 'book-info' })],
    ['/book-page?page', () => pageOp(page())],
    ['/book-open?v', () => openOp(version())],
    ['/book-at?page&v', () => atOp(version(), page())],
  ]);
  const shape = `${u.pathname}?${[...u.searchParams.keys()].sort().join('&')}`;
  return ops.get(shape)?.() ?? null;
}

export const isBookOp = (op: { op: string }): op is BookOp => op.op.startsWith('book-');

/** Start-of-frame markers (every SOFn but DHT, JPG and DAC). */
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const u16 = (b: Uint8Array, i: number): number => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
const isJpeg = (b: Uint8Array): boolean => b[0] === 0xff && b[1] === 0xd8;

/** The pixel size in a JPEG's frame header; null when there is none. */
export function jpegSize(b: Uint8Array): BookPageSize | null {
  let i = isJpeg(b) ? 2 : b.length;
  while (i + 9 < b.length && b[i] === 0xff) {
    if (SOF.has(b[i + 1] ?? 0)) return { w: u16(b, i + 7), h: u16(b, i + 5) };
    i += 2 + u16(b, i + 2);
  }
  return null;
}
