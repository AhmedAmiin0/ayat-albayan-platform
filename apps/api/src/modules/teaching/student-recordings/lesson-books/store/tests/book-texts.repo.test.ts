import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BookTextsRepo } from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aTypedBook,
  TYPED_ID,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

const OTHER = 'b'.repeat(64);

describe('BookTextsRepo (docs/74 Phase 2)', () => {
  it('reads one version of a typed book with explicit columns', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_book_texts: [{ data: { body: aTypedBook() } }] });
    expect(await new BookTextsRepo(db).text(TYPED_ID, VERSION)).toEqual(aTypedBook());
    expect(argsOf('lesson_book_texts', 'select')).toEqual(['body']);
    const filters = calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(filters).toEqual([
      ['book_id', TYPED_ID],
      ['version', VERSION],
    ]);
  });

  it('answers null for a version it does not hold', async () => {
    const { db } = fakeDb({ lesson_book_texts: [{ data: null }] });
    expect(await new BookTextsRepo(db).text(TYPED_ID, VERSION)).toBeNull();
  });

  it('throws on a stored body that is not a typed book', async () => {
    const { db } = fakeDb({ lesson_book_texts: [{ data: { body: { chapters: 'x' } } }] });
    await expect(new BookTextsRepo(db).text(TYPED_ID, VERSION)).rejects.toThrow();
  });

  it('reads the versions of many books in one query, keyed by book and version', async () => {
    const rows = [
      { book_id: TYPED_ID, version: VERSION, body: aTypedBook() },
      { book_id: TYPED_ID, version: OTHER, body: aTypedBook() },
    ];
    const { db, argsOf } = fakeDb({ lesson_book_texts: [{ data: rows }] });
    const texts = await new BookTextsRepo(db).texts([{ bookId: TYPED_ID, version: VERSION }]);
    expect([...texts.keys()]).toEqual([`${TYPED_ID}:${VERSION}`]);
    expect(argsOf('lesson_book_texts', 'in')).toEqual(['book_id', [TYPED_ID]]);
  });

  it('reads nothing for no marks', async () => {
    const { db, calls } = fakeDb({});
    expect((await new BookTextsRepo(db).texts([])).size).toBe(0);
    expect(calls).toHaveLength(0);
  });
});
