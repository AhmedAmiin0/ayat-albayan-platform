import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BooksRepo } from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aBook,
  BOOK_ID,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

const TEACHER = '7e000000-0000-4000-8000-000000000001';
const NOW = new Date('2026-12-20T09:00:00Z');

describe('BooksRepo', () => {
  it('lists newest first with explicit columns, bounded', async () => {
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: [aBook().build()] }] });
    expect(await new BooksRepo(db).list()).toHaveLength(1);
    expect(String(argsOf('lesson_books', 'select')?.[0])).toContain('lesson_book_teachers');
    expect(argsOf('lesson_books', 'order')).toEqual(['created_at', { ascending: false }]);
    expect(argsOf('lesson_books', 'range')).toBeDefined();
  });

  it('the library: ready, switched-on books of the kinds asked, never a teacher’s own', async () => {
    const row = aBook().ready(3).forAll().build();
    const { db, calls, argsOf } = fakeDb({ lesson_books: [{ data: [row] }] });
    const [book] = await new BooksRepo(db).library(['pdf', 'text']);
    expect(book).toMatchObject({ id: BOOK_ID, audience: 'all_teachers', page_count: 3 });
    const filters = calls.filter((c) => ['eq', 'neq', 'in'].includes(c.method));
    expect(filters.map((c) => [c.method, ...c.args])).toEqual([
      ['eq', 'status', 'ready'],
      ['eq', 'enabled', true],
      ['neq', 'audience', 'owner'],
      ['in', 'kind', ['pdf', 'text']],
    ]);
    expect(argsOf('lesson_books', 'range')).toBeDefined();
  });

  it('creates a processing book with its source path and creator', async () => {
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: aBook().build() }] });
    const input = { id: BOOK_ID, title: 'نور', version: VERSION, sourcePath: 'p', createdBy: 'u' };
    await new BooksRepo(db).create({ ...input, ownerTeacherId: null });
    expect(argsOf('lesson_books', 'insert')?.[0]).toEqual({
      id: BOOK_ID,
      title: 'نور',
      version: VERSION,
      source_path: 'p',
      audience: 'chosen',
      owner_teacher_id: null,
      created_by: 'u',
    });
  });

  it("a teacher's own upload is audience owner", async () => {
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: aBook().build() }] });
    const input = { id: BOOK_ID, title: 'ن', version: VERSION, sourcePath: 'p', createdBy: 'u' };
    await new BooksRepo(db).create({ ...input, ownerTeacherId: TEACHER });
    expect(argsOf('lesson_books', 'insert')?.[0]).toMatchObject({
      audience: 'owner',
      owner_teacher_id: TEACHER,
    });
  });

  it('queues an uploaded book only once: processing and not yet queued', async () => {
    const { db, calls } = fakeDb({ lesson_books: [{ data: null }] });
    expect(await new BooksRepo(db).queueUploaded(BOOK_ID, NOW)).toBeNull();
    const filters = calls.filter((c) => ['eq', 'is'].includes(c.method)).map((c) => c.args);
    expect(filters).toEqual([
      ['id', BOOK_ID],
      ['status', 'processing'],
      ['render_queued_at', null],
    ]);
  });

  it('fails a refused upload only while it still waits for its file', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: null }] });
    await new BooksRepo(db).failWaiting(BOOK_ID, { reason: 'ليس PDF', now: NOW });
    expect(argsOf('lesson_books', 'update')?.[0]).toEqual({
      status: 'failed',
      failure_reason: 'ليس PDF',
      updated_at: NOW.toISOString(),
    });
    const filters = calls.filter((c) => ['eq', 'is'].includes(c.method)).map((c) => c.args);
    expect(filters).toEqual([
      ['id', BOOK_ID],
      ['status', 'processing'],
      ['render_queued_at', null],
    ]);
  });

  it('requeues a failed book only, clearing its reason and claim', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: aBook().build() }] });
    await new BooksRepo(db).requeueFailed(BOOK_ID, NOW);
    expect(argsOf('lesson_books', 'update')?.[0]).toEqual({
      status: 'processing',
      failure_reason: null,
      render_queued_at: NOW.toISOString(),
      render_claimed_at: null,
      updated_at: NOW.toISOString(),
    });
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toContainEqual([
      'status',
      'failed',
    ]);
  });

  it('assigns in one call; the function refusals become 404 and 409', async () => {
    const ok = fakeDb({ 'rpc:assign_lesson_book': [{ data: null }] });
    await new BooksRepo(ok.db).assign(BOOK_ID, { audience: 'chosen', teacher_ids: [TEACHER] });
    expect(ok.argsOf('rpc:assign_lesson_book', 'rpc')).toEqual([
      { p_book: BOOK_ID, p_audience: 'chosen', p_teachers: [TEACHER] },
    ]);
    for (const [code, status] of [
      ['book_not_found', 404],
      ['book_is_own', 409],
    ] as const) {
      const { db } = fakeDb({
        'rpc:assign_lesson_book': [{ error: { code: 'P0001', message: code } }],
      });
      const all = { audience: 'all_teachers' as const, teacher_ids: [] };
      await expect(new BooksRepo(db).assign(BOOK_ID, all)).rejects.toMatchObject({ status });
    }
  });

  it("reads the room's books and the open check through the shared rule", async () => {
    const { db, argsOf } = fakeDb({
      'rpc:lesson_room_books_of': [{ data: [] }],
      'rpc:may_open_book': [{ data: true }],
    });
    const repo = new BooksRepo(db);
    expect(await repo.roomBooks(TEACHER, ['pdf', 'text'])).toEqual({ books: [] });
    expect(argsOf('rpc:lesson_room_books_of', 'rpc')).toEqual([
      { p_teacher: TEACHER, p_kinds: ['pdf', 'text'] },
    ]);
    expect(await repo.mayOpen(BOOK_ID, TEACHER)).toBe(true);
    expect(argsOf('rpc:may_open_book', 'rpc')).toEqual([{ p_book: BOOK_ID, p_teacher: TEACHER }]);
  });
});
