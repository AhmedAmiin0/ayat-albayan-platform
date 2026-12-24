import { describe, expect, it, vi } from 'vitest';
import { PdfToolError } from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { BookRenderer } from '@/modules/teaching/student-recordings/lesson-books/render';
import type { StorageService } from '@/common/storage/storage.service';
import { BOOK, fakeSandbox, fakeStorage, PDF_SHA, SOURCE } from './render.fakes';

const claim = { id: BOOK, version: PDF_SHA, sourcePath: SOURCE };

function renderer(pages = 4) {
  const storage = fakeStorage();
  const sandbox = fakeSandbox(pages);
  const r = new BookRenderer(storage as unknown as StorageService, sandbox);
  const render = () => r.render({ claim, maxPages: 400, stopping: () => false });
  return { storage, sandbox, render };
}

// A 50 MB book goes to ayat-pdf once (it keeps the file), not once per page.
describe('BookRenderer sends the book to the sandbox once', () => {
  it('opens it once with its version, then asks each page by version', async () => {
    const t = renderer();
    await t.render();
    expect(t.storage.download).toHaveBeenCalledTimes(1);
    expect(t.sandbox.open).toHaveBeenCalledTimes(1);
    expect(vi.mocked(t.sandbox.open).mock.calls[0]?.[1]).toBe(PDF_SHA);
    const asked = vi.mocked(t.sandbox.page).mock.calls.map(([version, page]) => [version, page]);
    expect(asked).toEqual([1, 2, 3, 4].map((page) => [PDF_SHA, page]));
  });

  it('a sandbox that lost the book mid-way leaves it queued for the next run', async () => {
    const t = renderer();
    vi.mocked(t.sandbox.page).mockRejectedValueOnce(new PdfToolError('unavailable'));
    await expect(t.render()).rejects.toMatchObject({ reason: 'unavailable' });
  });
});
