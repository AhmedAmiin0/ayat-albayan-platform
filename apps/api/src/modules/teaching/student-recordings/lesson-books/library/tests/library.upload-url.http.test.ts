import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import {
  OWNER_TEACHER,
  TEACHER_OF,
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
    const key = String(slot?.path);
    const [id, version, file] = key.split('/');
    expect([UUID.test(id ?? ''), version, file]).toEqual([true, VERSION, 'source.pdf']);
    expect(t.repo.create).toHaveBeenCalledWith({
      id,
      title: 'نور البيان',
      version: VERSION,
      sourcePath: `minio:${key}`,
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

  const own = (who: 'admin' | 'librarian' | 'uploader') =>
    t.call({ method: 'POST', url: '/books/own/upload-url', who, body: upload() });

  it('an admin with no teacher record adds an unassigned library book from the room', async () => {
    const res = await own('admin');
    expect(res.statusCode).toBe(200);
    expect(t.repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ ownerTeacherId: null, createdBy: 'ad-1' }),
    );
  });

  it('a teacher who also manages the library still uploads a book only they see', async () => {
    expect((await own('librarian')).statusCode).toBe(200);
    expect(t.repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ ownerTeacherId: TEACHER_OF['li-1'] }),
    );
  });

  it('neither a teacher record nor books.manage: 403 not_a_teacher, nothing signed', async () => {
    t.teachers.idByProfile.mockResolvedValueOnce(null);
    const res = await own('uploader');
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_a_teacher']);
    expect(t.storage.signedUpload).not.toHaveBeenCalled();
    expect(t.repo.create).not.toHaveBeenCalled();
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
