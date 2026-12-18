import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import { aBook, BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof libraryApp>>;
const TEACHER = '7e000000-0000-4000-8000-000000000001';

describe('the library: list, assign, rename, switch and retry (books.manage)', () => {
  let t: App;
  beforeAll(async () => {
    t = await libraryApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('lists every book with its teachers, newest first as stored', async () => {
    t.repo.list.mockResolvedValueOnce([aBook().ready().chosen(TEACHER).build()]);
    const res = await t.call({ method: 'GET', url: '/books', who: 'admin' });
    expect(res.json().books).toEqual([
      expect.objectContaining({ id: BOOK_ID, teacher_ids: [TEACHER] }),
    ]);
  });

  it('assigns chosen teachers in one call and answers the book as it now is', async () => {
    const body = { audience: 'chosen', teacher_ids: [TEACHER] };
    t.repo.byId.mockResolvedValueOnce(aBook().ready().chosen(TEACHER).build());
    const res = await t.call({
      method: 'PUT',
      url: `/books/${BOOK_ID}/teachers`,
      who: 'admin',
      body,
    });
    expect([res.statusCode, res.json().teacher_ids]).toEqual([200, [TEACHER]]);
    expect(t.repo.assign).toHaveBeenCalledWith(BOOK_ID, body);
  });

  it('chosen with no teacher is 400; an own book cannot be assigned (409)', async () => {
    const empty = { audience: 'chosen', teacher_ids: [] };
    const res = await t.call({
      method: 'PUT',
      url: `/books/${BOOK_ID}/teachers`,
      who: 'admin',
      body: empty,
    });
    expect(res.statusCode).toBe(400);
    const { ConflictException } = await import('@nestjs/common');
    t.repo.assign.mockRejectedValueOnce(new ConflictException({ code: 'book_is_own' }));
    const body = { audience: 'all_teachers', teacher_ids: [] };
    const own = await t.call({
      method: 'PUT',
      url: `/books/${BOOK_ID}/teachers`,
      who: 'admin',
      body,
    });
    expect(own.statusCode).toBe(409);
  });

  it('renames and switches off; an empty patch is 400 and an unknown book 404', async () => {
    const off = await t.call({
      method: 'PATCH',
      url: `/books/${BOOK_ID}`,
      who: 'admin',
      body: { enabled: false },
    });
    expect(off.statusCode).toBe(200);
    expect(t.repo.patch).toHaveBeenCalledWith(BOOK_ID, { enabled: false }, expect.any(Date));
    const empty = await t.call({
      method: 'PATCH',
      url: `/books/${BOOK_ID}`,
      who: 'admin',
      body: {},
    });
    expect(empty.statusCode).toBe(400);
    t.repo.patch.mockResolvedValueOnce(null);
    const gone = await t.call({
      method: 'PATCH',
      url: `/books/${BOOK_ID}`,
      who: 'admin',
      body: { title: 'x' },
    });
    expect(gone.statusCode).toBe(404);
  });

  it('retry queues a failed book again under the same key and kicks the job', async () => {
    const res = await t.call({ method: 'POST', url: `/books/${BOOK_ID}/retry`, who: 'admin' });
    expect(res.statusCode).toBe(200);
    expect(t.repo.requeueFailed).toHaveBeenCalledWith(BOOK_ID, expect.any(Date));
    expect(t.job.kick).toHaveBeenCalledOnce();
  });

  it('retry of a book that is not failed is 409 book_not_failed; unknown is 404', async () => {
    t.repo.requeueFailed.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    t.repo.byId.mockResolvedValueOnce(aBook().ready().build());
    const ready = await t.call({ method: 'POST', url: `/books/${BOOK_ID}/retry`, who: 'admin' });
    expect([ready.statusCode, ready.json().code]).toEqual([409, 'book_not_failed']);
    t.repo.byId.mockResolvedValueOnce(null);
    expect(
      (await t.call({ method: 'POST', url: `/books/${BOOK_ID}/retry`, who: 'admin' })).statusCode,
    ).toBe(404);
    expect(t.job.kick).not.toHaveBeenCalled();
  });
});
