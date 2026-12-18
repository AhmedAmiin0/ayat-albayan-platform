import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seedWordMarks, type WordMarksSeed } from '../../support/teaching/word-marks-seed';

// docs/74 «API and RLS» (migrations 20261220000110 and 20261220000150), the wall behind the API:
// only the service-role save writes a book mark, a replayed batch saves once, a reused key is
// refused, a ring is kept per student with its newest note, open_books_of answers may_open_book
// for a batch, and a disabled book keeps its title.
// Rolled back; database only.

const KEY = '9a1c2b3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const KEY_B = '9a1c2b3d-4e5f-4a6b-8c7d-0e1f2a3b4c5e';
const KEY_C = '9a1c2b3d-4e5f-4a6b-8c7d-0e1f2a3b4c5f';
const MARK = 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
const VERSION = 'b'.repeat(64);

const book = async (tx: Tx, input: { title: string; audience: string; enabled?: boolean }) => {
  const [b] = await tx<{ id: string }[]>`insert into public.lesson_books
    (title, status, version, page_count, audience, enabled)
    values (${input.title}, 'ready', ${VERSION}, 3, ${input.audience}, ${input.enabled ?? true})
    returning id`;
  if (!b) throw new Error('book not written');
  return b.id;
};

interface SaveInput {
  s: WordMarksSeed;
  bookId: string;
  student?: string;
  key?: string;
  note?: string;
}

const save = (tx: Tx, input: SaveInput) =>
  tx<{ saved: number; replayed: boolean }[]>`select * from public.save_page_marks(
    ${input.key ?? KEY}, ${input.s.lessonId}, ${input.student ?? input.s.studentId},
    ${input.s.teacher},
    ${tx.json([
      {
        id: MARK,
        book_id: input.bookId,
        book_version: VERSION,
        page: 2,
        x: 0.5,
        y: 0.25,
        kind: 'mistake',
        ...(input.note === undefined ? {} : { note: input.note }),
      },
    ])})`;

const countAs = (tx: Tx, input: { s: WordMarksSeed; uid: string }) =>
  as(
    tx,
    input.uid,
    () => tx<{ n: number }[]>`select count(*)::int as n
    from public.lesson_page_marks where lesson_id = ${input.s.lessonId}`,
  ).then((r) => r[0]?.n);

test.describe('lesson_page_marks RLS (docs/74)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a replayed batch saves once and enqueues one event', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      expect(await save(tx, { s, bookId })).toEqual([{ saved: 1, replayed: false }]);
      expect(await save(tx, { s, bookId })).toEqual([{ saved: 1, replayed: true }]);
      const events = await tx<{ kind: string }[]>`select kind from public.domain_events
        where id = ${KEY}`;
      expect(events).toEqual([{ kind: 'lesson.page_marks.saved' }]);
    });
  });

  test('group lesson: a ring reaches each student saved to; a new note replaces', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      expect(await save(tx, { s, bookId })).toEqual([{ saved: 1, replayed: false }]);
      const other = { s, bookId, student: s.otherStudentId, key: KEY_B };
      expect(await save(tx, other)).toEqual([{ saved: 1, replayed: false }]);
      const noted = { s, bookId, key: KEY_C, note: 'أعد السطر' };
      expect(await save(tx, noted)).toEqual([{ saved: 1, replayed: false }]);
      const marks = await tx<{ student_id: string; note: string | null }[]>`select student_id, note
        from public.lesson_page_marks where lesson_id = ${s.lessonId} order by note nulls first`;
      expect(marks).toEqual([
        { student_id: s.otherStudentId, note: null },
        { student_id: s.studentId, note: 'أعد السطر' },
      ]);
    });
  });

  test('the same ring saved again unchanged under a new key counts nothing new', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      await save(tx, { s, bookId });
      expect(await save(tx, { s, bookId, key: KEY_B })).toEqual([{ saved: 0, replayed: false }]);
    });
  });

  test('a key reused for another student is refused, not replayed', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      await save(tx, { s, bookId });
      const reuse = () => save(tx, { s, bookId, student: s.otherStudentId });
      const failure = await tx.savepoint(reuse).then(
        () => null,
        (e: unknown) => String(e),
      );
      expect(failure).toContain('page_mark_key_reused');
    });
  });

  test('the lesson teacher and the admin read; another teacher reads nothing; no client writes', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const bookId = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      await save(tx, { s, bookId });
      expect(await countAs(tx, { s, uid: s.teacher })).toBe(1);
      expect(await countAs(tx, { s, uid: s.admin })).toBe(1);
      expect(await countAs(tx, { s, uid: s.otherTeacher })).toBe(0);
      const call = () => as(tx, s.teacher, () => save(tx, { s, bookId }));
      expect(await tx.savepoint(call).then(() => 'ok', errorCode)).toBe('42501');
    });
  });

  test('open_books_of keeps the open books only; a disabled book keeps its title', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const open = await book(tx, { title: 'نور البيان', audience: 'all_teachers' });
      const chosen = await book(tx, { title: 'كتاب لغيره', audience: 'chosen' });
      const openOf = () => tx<{ id: string }[]>`select id from public.open_books_of(
        ${s.teacherId}, ${[open, chosen, open]}::uuid[]) as id`;
      expect(await openOf()).toEqual([{ id: open }]);
      await save(tx, { s, bookId: open });
      await tx`update public.lesson_books set enabled = false where id = ${open}`;
      expect(await openOf()).toEqual([]);
      const [m] = await tx<{ title: string }[]>`select b.title from public.lesson_page_marks m
        join public.lesson_books b on b.id = m.book_id where m.lesson_id = ${s.lessonId}`;
      expect(m?.title).toBe('نور البيان');
    });
  });
});
