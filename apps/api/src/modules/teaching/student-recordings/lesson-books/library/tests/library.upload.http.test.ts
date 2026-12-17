import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import {
  aBook,
  BOOK_ID,
  OWNER_TEACHER,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof libraryApp>>;
const MiB = 1024 * 1024;
const upload = (over: object = {}) => ({
  title: 'نور البيان',
  version: VERSION,
  size: 1000,
  ...over,
});
const UUID = /^[0-9a-f-]{36}$/;

describe('POST /books/upload-url and /books/own/upload-url', () => {
  let t: App;
  beforeAll(async () => {
    t = await libraryApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('a library upload: a processing book with no teacher yet and a PUT for its source.pdf', async () => {
    const res = await t.call({
      method: 'POST',
      url: '/books/upload-url',
      who: 'admin',
      body: upload(),
    });
    expect(res.statusCode).toBe(200);
    const [slot] = t.storage.signedUpload.mock.calls[0] ?? [];
    expect(slot).toMatchObject({
      bucket: 'lesson-books',
      file: { size: 1000, mime: 'application/pdf' },
    });
    const [id, version, file] = String(slot?.path).split('/');
    expect([UUID.test(id ?? ''), version, file]).toEqual([true, VERSION, 'source.pdf']);
    expect(t.repo.create).toHaveBeenCalledWith({
      id,
      title: 'نور البيان',
      version: VERSION,
      sourcePath: `minio:${slot?.path}`,
      ownerTeacherId: null,
      createdBy: 'ad-1',
    });
    expect(res.json().upload).toMatchObject({
      bucket: 'lesson-books',
      signed_url: 'https://files.test/put',
    });
  });

  it("a teacher's own upload belongs to that teacher's row", async () => {
    const res = await t.call({
      method: 'POST',
      url: '/books/own/upload-url',
      who: 'uploader',
      body: upload(),
    });
    expect(res.statusCode).toBe(200);
    expect(t.repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ ownerTeacherId: OWNER_TEACHER }),
    );
  });

  it('over books_max_mb is 413 book_too_large, nothing created or signed', async () => {
    t.settings.read.mockResolvedValueOnce({ books_max_mb: 10, books_max_pages: 400 });
    const res = await t.call({
      method: 'POST',
      url: '/books/upload-url',
      who: 'admin',
      body: upload({ size: 10 * MiB + 1 }),
    });
    expect([res.statusCode, res.json().code]).toEqual([413, 'book_too_large']);
    expect(t.repo.create).not.toHaveBeenCalled();
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
  });

  it('exactly books_max_mb passes; a version that is not a sha256 is 400', async () => {
    t.settings.read.mockResolvedValueOnce({ books_max_mb: 10, books_max_pages: 400 });
    const ok = await t.call({
      method: 'POST',
      url: '/books/upload-url',
      who: 'admin',
      body: upload({ size: 10 * MiB }),
    });
    expect(ok.statusCode).toBe(200);
    const bad = await t.call({
      method: 'POST',
      url: '/books/upload-url',
      who: 'admin',
      body: upload({ version: 'abc' }),
    });
    expect(bad.statusCode).toBe(400);
  });
});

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

  it('no stored file is 400 book_not_uploaded; a stored file over books_max_mb is 413', async () => {
    t.storage.head.mockResolvedValueOnce(null);
    const missing = await t.call({ method: 'POST', url, who: 'admin' });
    expect([missing.statusCode, missing.json().code]).toEqual([400, 'book_not_uploaded']);
    t.storage.info.mockResolvedValueOnce({ size: 61 * MiB, contentType: 'application/pdf' });
    const big = await t.call({ method: 'POST', url, who: 'admin' });
    expect([big.statusCode, big.json().code]).toEqual([413, 'book_too_large']);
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
