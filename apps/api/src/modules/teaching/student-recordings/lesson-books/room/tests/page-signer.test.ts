import { describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import { BOOK_ID, VERSION } from '@/modules/teaching/student-recordings/lesson-books/testing';
import { PageSigner } from '@/modules/teaching/student-recordings/lesson-books/room/page-signer';

const manifest = {
  v: 1,
  version: VERSION,
  pages: [1, 2, 3].map((n) => ({ w: 1280, h: 1800 + n })),
};
const ROOT = `${BOOK_ID}/${VERSION}`;
const book = { id: BOOK_ID, version: VERSION, pageCount: 3, filesPath: ROOT };

function signer() {
  const storage = {
    download: vi.fn(async () => new TextEncoder().encode(JSON.stringify(manifest))),
    signedDownloads: vi.fn(
      async (input: { paths: readonly string[] }) =>
        new Map(input.paths.map((p) => [p, `https://files.test/${p}?sig`])),
    ),
  };
  return { storage, signer: new PageSigner(storage as unknown as StorageService) };
}

describe('PageSigner.signPages: any set of pages of a book version (docs/78 later view)', () => {
  it('signs only the pages asked, in one storage call, each with its size', async () => {
    const t = signer();
    const now = new Date('2026-12-18T10:00:00Z');
    const signed = await t.signer.signPages(book, { pages: [3, 1], now });
    expect(signed.pages).toEqual([
      {
        page: 3,
        url: `https://files.test/${ROOT}/pages/3.jpg?sig`,
        thumb_url: `https://files.test/${ROOT}/thumbs/3.jpg?sig`,
        w: 1280,
        h: 1803,
      },
      {
        page: 1,
        url: `https://files.test/${ROOT}/pages/1.jpg?sig`,
        thumb_url: `https://files.test/${ROOT}/thumbs/1.jpg?sig`,
        w: 1280,
        h: 1801,
      },
    ]);
    expect(signed.expires_at).toBe('2026-12-18T10:10:00.000Z');
    expect(t.storage.signedDownloads).toHaveBeenCalledTimes(1);
  });

  it('drops a page the book does not have', async () => {
    const t = signer();
    const signed = await t.signer.signPages(book, { pages: [2, 9], now: new Date() });
    expect(signed.pages.map((p) => p.page)).toEqual([2]);
  });
});
