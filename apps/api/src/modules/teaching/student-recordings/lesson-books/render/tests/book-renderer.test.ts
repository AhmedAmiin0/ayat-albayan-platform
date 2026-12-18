import { bookManifestSchema } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { PdfToolError } from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { BookRenderer } from '@/modules/teaching/student-recordings/lesson-books/render';
import { ar } from '@/common/infra/i18n/server-text';
import type { StorageService } from '@/common/storage/storage.service';
import { BOOK, fakeSandbox, fakeStorage, PDF_SHA, SOURCE } from './render.fakes';

const claim = { id: BOOK, version: PDF_SHA, sourcePath: SOURCE };
const F = ar.bookApi.failure;

function renderer(over: { storage?: ReturnType<typeof fakeStorage>; pages?: number } = {}) {
  const storage = over.storage ?? fakeStorage();
  const sandbox = fakeSandbox(over.pages);
  const r = new BookRenderer(storage as unknown as StorageService, sandbox);
  const stopping = vi.fn(() => false);
  const render = (maxPages = 400) => r.render({ claim, maxPages, stopping });
  return { storage, sandbox, stopping, render };
}

describe('BookRenderer (docs/74 «PDF to pages»)', () => {
  it('renders one page at a time and writes each page, thumb and the manifest', async () => {
    const t = renderer();
    expect(await t.render()).toEqual({
      status: 'ready',
      pageCount: 3,
      filesPath: `minio:${BOOK}/${PDF_SHA}`,
    });
    expect(t.sandbox.calls).toEqual([1, 2, 3]);
    const root = `${BOOK}/${PDF_SHA}`;
    expect([...t.storage.objects.keys()].sort()).toEqual(
      [
        `${root}/manifest.json`,
        ...[1, 2, 3].map((n) => `${root}/pages/${n}.jpg`),
        ...[1, 2, 3].map((n) => `${root}/thumbs/${n}.jpg`),
      ].sort(),
    );
    const stored = t.storage.objects.get(`${root}/manifest.json`);
    const manifest = bookManifestSchema.parse(JSON.parse(new TextDecoder().decode(stored?.body)));
    expect(manifest).toEqual({
      v: 1,
      version: PDF_SHA,
      pages: [1, 2, 3].map((n) => ({ w: 1280, h: 1800 + n })),
    });
    expect(t.storage.objects.get(`${root}/pages/1.jpg`)?.contentType).toBe('image/jpeg');
  });

  it('a file whose hash is not its version fails, the sandbox never asked', async () => {
    const t = renderer({ storage: fakeStorage(new TextEncoder().encode('%PDF-1.4 other')) });
    expect(await t.render()).toEqual({ status: 'failed', reason: F.mismatch });
    expect(t.sandbox.info).not.toHaveBeenCalled();
  });

  it('a missing source fails with its reason', async () => {
    const t = renderer({ storage: fakeStorage(null) });
    expect(await t.render()).toEqual({ status: 'failed', reason: F.missing });
  });

  it('a locked or broken file (0 pages) fails «protected or damaged»; nothing is written', async () => {
    const t = renderer({ pages: 0 });
    expect(await t.render()).toEqual({ status: 'failed', reason: F.locked });
    expect(t.storage.upload).not.toHaveBeenCalled();
  });

  it('more pages than books_max_pages fails with a clear reason before any page', async () => {
    const t = renderer({ pages: 5 });
    expect(await t.render(4)).toEqual({ status: 'failed', reason: F.tooManyPages });
    expect(t.sandbox.calls).toEqual([]);
  });

  it('a call the sandbox could not finish fails as unreadable, never as protected', async () => {
    const t = renderer();
    vi.mocked(t.sandbox.page).mockRejectedValueOnce(new PdfToolError('failed'));
    expect(await t.render()).toEqual({ status: 'failed', reason: F.unreadable });
    const u = renderer();
    vi.mocked(u.sandbox.info).mockRejectedValueOnce(new PdfToolError('failed'));
    expect(await u.render()).toEqual({ status: 'failed', reason: F.unreadable });
    expect(F.unreadable).not.toBe(F.locked);
  });

  it('a worker stopping between pages throws, so the job leaves the book queued', async () => {
    const t = renderer();
    t.stopping.mockReturnValueOnce(false).mockReturnValue(true);
    await expect(t.render()).rejects.toThrow(/stopping/);
    expect(t.sandbox.calls).toEqual([1]);
    expect(t.storage.objects.has(`${BOOK}/${PDF_SHA}/manifest.json`)).toBe(false);
  });

  it('a busy or absent sandbox throws: the job retries later, the book stays processing', async () => {
    for (const reason of ['busy', 'unavailable'] as const) {
      const t = renderer();
      vi.mocked(t.sandbox.info).mockRejectedValueOnce(new PdfToolError(reason));
      await expect(t.render()).rejects.toMatchObject({ reason });
    }
  });
});
