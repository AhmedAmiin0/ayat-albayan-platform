import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askBookAt, askBookOpen } from '@/modules/messaging/inbox/files/pdf/book';
import {
  bookPageCountAt,
  renderBookPageAt,
} from '@/modules/messaging/inbox/files/pdf/book/book-render';
import { serve } from '@/modules/messaging/inbox/files/pdf/pdf-sandbox.handler';

// The book kept on disk, through the real handler on a temp socket and the real client; poppler
// is mocked (book-render.test.ts covers its flags). The file itself is really written and read.
vi.mock('@/modules/messaging/inbox/files/pdf/book/book-render', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  bookPageCountAt: vi.fn(),
  renderBookPageAt: vi.fn(),
}));
const count = vi.mocked(bookPageCountAt);
const render = vi.mocked(renderBookPageAt);
const PDF = new TextEncoder().encode('%PDF-1.4 a book sent once');
const V = createHash('sha256').update(PDF).digest('hex');
const image = { jpg: new Uint8Array([1]), thumb: new Uint8Array([2]), w: 1280, h: 1811 };
let dir = '';
let socket = '';
let server: Server | null = null;

beforeEach(async () => {
  count.mockReset().mockResolvedValue(3);
  render.mockReset().mockResolvedValue(image);
  dir = await mkdtemp(join(tmpdir(), 'pdfs-'));
  socket = join(dir, 'pdf.sock');
  server = await serve(socket);
});
afterEach(async () => {
  const s = server;
  s?.closeAllConnections();
  await new Promise<void>((ok) => (s ? s.close(() => ok()) : ok()));
  await rm(dir, { recursive: true, force: true });
});

describe('a book sent to ayat-pdf once, its pages rendered from the kept file', () => {
  it('opens the book (its page count), then renders each page with no body sent', async () => {
    await expect(askBookOpen(PDF, { version: V, socket })).resolves.toBe(3);
    const page = await askBookAt({ version: V, page: 2, socket });
    expect([page.w, page.h, [...page.jpg], [...page.thumb]]).toEqual([1280, 1811, [1], [2]]);
    const [path, call] = render.mock.calls[0] ?? [];
    expect([String(path).endsWith(`${V}.pdf`), call?.page]).toEqual([true, 2]);
    expect(String(count.mock.calls[0]?.[0])).toBe(path);
  });

  it('bytes that are not the version are refused and nothing is rendered', async () => {
    const wrong = askBookOpen(PDF, { version: 'b'.repeat(64), socket });
    await expect(wrong).rejects.toMatchObject({ reason: 'failed' });
    expect(count).not.toHaveBeenCalled();
  });

  it('a page of a book no longer kept is unavailable: the job opens it again later', async () => {
    await askBookOpen(PDF, { version: V, socket });
    const other = new TextEncoder().encode('%PDF-1.4 another book');
    const v2 = createHash('sha256').update(other).digest('hex');
    await askBookOpen(other, { version: v2, socket });
    await expect(askBookAt({ version: V, page: 1, socket })).rejects.toMatchObject({
      reason: 'unavailable',
    });
  });
});
