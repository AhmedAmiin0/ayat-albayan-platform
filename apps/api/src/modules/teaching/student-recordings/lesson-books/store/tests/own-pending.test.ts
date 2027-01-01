import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BooksRepo, toOwnPending } from '@/modules/teaching/student-recordings/lesson-books/store';
import { BOOK_ID, OWNER_TEACHER } from '@/modules/teaching/student-recordings/lesson-books/testing';

const TEXTS = {
  locked: 'الملف محمي أو تالف',
  tooManyPages: 'عدد صفحات الملف أكبر من الحد',
  mismatch: 'لا يطابق',
  missing: 'لم يصل الملف',
  unreadable: 'تعذّرت قراءة الملف',
  notPdf: 'ليس PDF',
  tooLarge: 'أكبر من الحد',
};
const row = { id: BOOK_ID, title: 'كتابي', status: 'processing', failure_reason: null };
const SINCE = new Date('2026-12-20T08:30:00Z');

describe("toOwnPending: a teacher's own uploads still on their way", () => {
  it('a book being prepared has no failure', () => {
    expect(toOwnPending([row], TEXTS)).toEqual([
      { id: BOOK_ID, title: 'كتابي', status: 'processing', failure: null },
    ]);
  });

  it('a failed book names its reason by key, so each app says it in its own language', () => {
    const failed = (reason: string) => ({ ...row, status: 'failed', failure_reason: reason });
    const got = toOwnPending([failed(TEXTS.locked), failed(TEXTS.tooManyPages)], TEXTS);
    expect(got.map((b) => b.failure)).toEqual(['locked', 'tooManyPages']);
  });

  it('a reason no key matches (an older or edited text) is «other»', () => {
    const failed = { ...row, status: 'failed', failure_reason: 'نص قديم' };
    expect(toOwnPending([failed], TEXTS)[0]?.failure).toBe('other');
  });

  it('a ready row is never pending (the contract refuses it)', () => {
    expect(() => toOwnPending([{ ...row, status: 'ready' }], TEXTS)).toThrow();
  });
});

describe('BooksRepo.ownPending', () => {
  it("reads only this teacher's queued uploads, processing or failed since the window", async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: [row] }] });
    const got = await new BooksRepo(db).ownPending(OWNER_TEACHER, SINCE);
    expect(got).toEqual([row]);
    expect(String(argsOf('lesson_books', 'select')?.[0])).toBe('id, title, status, failure_reason');
    const filters = calls.filter((c) => ['eq', 'not', 'or'].includes(c.method));
    expect(filters.map((c) => c.args)).toEqual([
      ['owner_teacher_id', OWNER_TEACHER],
      ['audience', 'owner'],
      ['render_queued_at', 'is', null],
      [`status.eq.processing,and(status.eq.failed,updated_at.gte.${SINCE.toISOString()})`],
    ]);
    expect(argsOf('lesson_books', 'order')).toEqual(['updated_at', { ascending: false }]);
    expect(argsOf('lesson_books', 'range')).toEqual([0, 4]);
  });
});

describe('BooksRepo.libraryPending', () => {
  it('reads only the library uploads this login added, with the limits of ownPending', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: [row] }] });
    expect(await new BooksRepo(db).libraryPending('ad-1', SINCE)).toEqual([row]);
    const filters = calls.filter((c) => ['eq', 'neq', 'not', 'or'].includes(c.method));
    expect(filters.map((c) => [c.method, ...c.args])).toEqual([
      ['eq', 'created_by', 'ad-1'],
      ['neq', 'audience', 'owner'],
      ['not', 'render_queued_at', 'is', null],
      ['or', `status.eq.processing,and(status.eq.failed,updated_at.gte.${SINCE.toISOString()})`],
    ]);
    expect(argsOf('lesson_books', 'range')).toEqual([0, 4]);
  });
});
