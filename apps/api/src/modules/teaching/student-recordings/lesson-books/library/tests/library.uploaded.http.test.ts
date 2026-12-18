import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import { aBook, BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof libraryApp>>;
const MiB = 1024 * 1024;
const F = ar.bookApi.failure;
const failedWith = (reason: string) => [BOOK_ID, { reason, now: expect.any(Date) }];

describe('POST /books/:id/uploaded: the stored bytes decide, never the name or the type', () => {
  let t: App;
  const url = `/books/${BOOK_ID}/uploaded`;
  beforeAll(async () => {
    t = await libraryApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('a file starting with %PDF- is queued for the render job, which is kicked', async () => {
    const res = await t.call({ method: 'POST', url, who: 'librarian' });
    expect([res.statusCode, res.json().id]).toEqual([200, BOOK_ID]);
    expect(t.storage.head).toHaveBeenCalledWith(
      { bucket: 'lesson-books', path: aBook().build().source_path },
      5,
    );
    expect(t.repo.queueUploaded).toHaveBeenCalledWith(BOOK_ID, expect.any(Date));
    expect(t.job.kick).toHaveBeenCalledOnce();
  });

  it('anything else is 400 book_not_pdf, even sent as application/pdf; nothing is queued', async () => {
    t.storage.head.mockResolvedValueOnce(new TextEncoder().encode('<html'));
    const res = await t.call({ method: 'POST', url, who: 'admin' });
    expect([res.statusCode, res.json().code]).toEqual([400, 'book_not_pdf']);
    expect(t.repo.queueUploaded).not.toHaveBeenCalled();
    expect(t.job.kick).not.toHaveBeenCalled();
  });

  it('a refused file ends the book failed with its reason, so no row stays processing', async () => {
    t.storage.head.mockResolvedValueOnce(new TextEncoder().encode('PK\u0003\u0004'));
    await t.call({ method: 'POST', url, who: 'admin' });
    expect(t.repo.failWaiting.mock.calls).toEqual([failedWith(F.notPdf)]);
  });

  it('no stored file is 400 book_not_uploaded; a stored file over books_max_mb is 413', async () => {
    t.storage.head.mockResolvedValueOnce(null);
    const missing = await t.call({ method: 'POST', url, who: 'admin' });
    expect([missing.statusCode, missing.json().code]).toEqual([400, 'book_not_uploaded']);
    t.storage.info.mockResolvedValueOnce({ size: 61 * MiB, contentType: 'application/pdf' });
    const big = await t.call({ method: 'POST', url, who: 'admin' });
    expect([big.statusCode, big.json().code]).toEqual([413, 'book_too_large']);
    expect(t.repo.failWaiting.mock.calls).toEqual([failedWith(F.missing), failedWith(F.tooLarge)]);
  });

  it('a book with no stored path is refused as not uploaded and ends failed', async () => {
    t.repo.byId.mockResolvedValueOnce({ ...aBook().build(), source_path: null });
    const res = await t.call({ method: 'POST', url, who: 'admin' });
    expect([res.statusCode, res.json().code]).toEqual([400, 'book_not_uploaded']);
    expect(t.repo.failWaiting.mock.calls).toEqual([failedWith(F.missing)]);
  });

  it('the owner teacher marks its own book; another uploader may not', async () => {
    t.repo.byId.mockResolvedValue(aBook().ownedBy().build());
    expect((await t.call({ method: 'POST', url, who: 'uploader' })).statusCode).toBe(200);
    t.repo.byId.mockResolvedValue(aBook().ownedBy('7e000000-0000-4000-8000-0000000000ee').build());
    expect((await t.call({ method: 'POST', url, who: 'uploader' })).statusCode).toBe(403);
    t.repo.byId.mockResolvedValue(aBook().build());
  });

  it('already queued or done: the book as it is, nothing queued again', async () => {
    t.repo.byId.mockResolvedValueOnce(aBook().ready().build());
    const res = await t.call({ method: 'POST', url, who: 'admin' });
    expect([res.statusCode, res.json().status]).toEqual([200, 'ready']);
    expect(t.repo.queueUploaded).not.toHaveBeenCalled();
  });

  it('an unknown book is 404', async () => {
    t.repo.byId.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'POST', url, who: 'admin' })).statusCode).toBe(404);
  });
});
