import { BOOK_MAX_BYTES_CEILING } from '@ab/shared';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askBookInfo, askBookPage } from '@/modules/messaging/inbox/files/pdf/book';
import { runBookOp } from '@/modules/messaging/inbox/files/pdf/book/book-render';
import { pdfPageCount } from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { parseOp, serve } from '@/modules/messaging/inbox/files/pdf/pdf-sandbox.handler';

// The book calls through the real handler on a temp socket, asked by the real client; poppler is
// mocked (book-render.test.ts covers its flags and outputs).
vi.mock('@/modules/messaging/inbox/files/pdf/book/book-render', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  runBookOp: vi.fn(),
}));
vi.mock('@/modules/messaging/inbox/files/pdf/pdf-render', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  pdfPageCount: vi.fn(),
}));
const runBook = vi.mocked(runBookOp);
const PDF = new TextEncoder().encode('%PDF-1.4 fake');
const b64 = (s: string) => Buffer.from(s).toString('base64');
let dir = '';
let socket = '';
let server: Server | null = null;

beforeEach(async () => {
  runBook.mockReset();
  dir = await mkdtemp(join(tmpdir(), 'pdfb-'));
  socket = join(dir, 'pdf.sock');
  server = await serve(socket);
});
afterEach(async () => {
  const s = server;
  s?.closeAllConnections();
  await new Promise<void>((ok) => (s ? s.close(() => ok()) : ok()));
  await rm(dir, { recursive: true, force: true });
});

describe('the sandbox: book calls beside the chat preview', () => {
  it('parses the book ops and keeps the chat ones', () => {
    expect(parseOp('POST', '/book-page?page=3')).toEqual({ op: 'book-page', page: 3 });
    expect(parseOp('POST', '/book-info')).toEqual({ op: 'book-info' });
    expect(parseOp('GET', '/book-info')).toBeNull();
    expect(parseOp('POST', '/pages')).toEqual({ op: 'pages' });
  });

  it('answers the page count and one page with its thumbnail and size', async () => {
    runBook.mockResolvedValueOnce({ pages: 3 });
    await expect(askBookInfo(PDF, { socket })).resolves.toBe(3);
    runBook.mockResolvedValueOnce({ jpg: b64('page'), thumb: b64('thumb'), w: 1280, h: 1811 });
    const page = await askBookPage(PDF, { page: 2, socket });
    expect([Buffer.from(page.jpg).toString(), Buffer.from(page.thumb).toString()]).toEqual([
      'page',
      'thumb',
    ]);
    expect([page.w, page.h]).toEqual([1280, 1811]);
    expect(runBook.mock.calls.map(([op]) => op)).toEqual([
      { op: 'book-info' },
      { op: 'book-page', page: 2 },
    ]);
  });

  it('a book body may pass the chat cap (10 MB); the chat preview keeps its own', async () => {
    runBook.mockResolvedValueOnce({ pages: 1 });
    await expect(askBookInfo(new Uint8Array(12 * 1024 * 1024), { socket })).resolves.toBe(1);
    const chat = import('@/modules/messaging/inbox/files/pdf/pdf-client');
    const tooBig = (await chat).pdfPageCount(new Uint8Array(12 * 1024 * 1024), { socket });
    await expect(tooBig).rejects.toMatchObject({ reason: 'failed' });
    expect(vi.mocked(pdfPageCount)).not.toHaveBeenCalled();
  });

  it('over the book ceiling is refused before poppler', async () => {
    const huge = new Uint8Array(BOOK_MAX_BYTES_CEILING + 1);
    await expect(askBookInfo(huge, { socket })).rejects.toMatchObject({ reason: 'failed' });
    expect(runBook).not.toHaveBeenCalled();
  });

  it('a malformed answer is failed, a busy sandbox is busy', async () => {
    runBook.mockResolvedValueOnce({ jpg: 'x', w: 0 });
    await expect(askBookPage(PDF, { page: 1, socket })).rejects.toMatchObject({ reason: 'failed' });
    const { PdfToolError } = await import('@/modules/messaging/inbox/files/pdf/pdf-render');
    runBook.mockRejectedValueOnce(new PdfToolError('busy'));
    await expect(askBookInfo(PDF, { socket })).rejects.toMatchObject({ reason: 'busy' });
  });
});
