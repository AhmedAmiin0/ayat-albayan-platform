import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seedBooks, type BooksSeed } from '../../support/teaching/books-rls-seed';

// docs/74 «API and RLS» (migrations 20261220000100, 20261220000130), the second wall behind the
// API: a teacher reads only the books open to them (ready, enabled: all teachers, chosen, own),
// a family reads nothing of the library, no client writes a book, the room's list applies the
// same rule, and a disabled book's old page marks keep it. Rolled back; database only.

const KEY = '9a3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e51';
/** What each teacher may open, newest first. */
const MINE = ['للجميع', 'مختار لي', 'كتابي'];
const THEIRS = ['للجميع', 'مختار لغيري', 'كتاب غيري'];

/** Only this seed's books: other specs may have left books of their own. */
const titlesAs = (tx: Tx, input: { s: BooksSeed; uid: string }) =>
  as(
    tx,
    input.uid,
    () => tx<{ title: string }[]>`select title from public.lesson_books
    where id = any(${tx.array(Object.values(input.s.books))}::uuid[])
    order by created_at desc`,
  ).then((rows) => rows.map((r) => r.title));

const insertAs = (tx: Tx, uid: string) =>
  tx
    .savepoint(() =>
      as(
        tx,
        uid,
        () => tx`insert into public.lesson_books (title, audience)
      values ('دخيل', 'all_teachers')`,
      ),
    )
    .then(() => 'ok', errorCode);

const roomBooks = (tx: Tx, input: { s: BooksSeed; teacherId: string }) =>
  tx<{ title: string }[]>`select title from public.lesson_room_books(${input.teacherId})
    where id = any(${tx.array(Object.values(input.s.books))}::uuid[])`.then((rows) =>
    rows.map((r) => r.title),
  );

const saveMark = (tx: Tx, s: BooksSeed) =>
  tx`select * from public.save_page_marks(${KEY}, ${s.lessonId}, ${s.studentId}, ${s.teacher},
    ${tx.json([
      {
        id: KEY,
        book_id: s.books['للجميع'] ?? '',
        book_version: 'a'.repeat(64),
        page: 2,
        x: 0.5,
        y: 0.25,
        kind: 'mistake',
      },
    ])})`;

test.describe('lesson_books RLS (docs/74)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a teacher reads only the ready, enabled books open to them', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      expect(await titlesAs(tx, { s, uid: s.teacher })).toEqual(MINE);
      expect(await titlesAs(tx, { s, uid: s.otherTeacher })).toEqual(THEIRS);
    });
  });

  test('the admin reads the whole library; a family reads nothing of it', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      expect(await titlesAs(tx, { s, uid: s.admin })).toHaveLength(7);
      expect(await titlesAs(tx, { s, uid: s.guardian })).toEqual([]);
      const chosen = await as(
        tx,
        s.guardian,
        () => tx`select book_id from public.lesson_book_teachers`,
      );
      expect(chosen).toHaveLength(0);
    });
  });

  test('nobody inserts a book directly, not even the admin', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      for (const uid of [s.teacher, s.admin, s.guardian]) {
        expect(await insertAs(tx, uid)).toBe('42501');
      }
    });
  });

  test("the room's list is the same rule, newest first; a client may not call it", async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      expect(await roomBooks(tx, { s, teacherId: s.teacherId })).toEqual(MINE);
      const theirs = await roomBooks(tx, { s, teacherId: s.otherTeacherId });
      expect(theirs).toEqual(THEIRS);
      const call = () => as(tx, s.teacher, () => roomBooks(tx, { s, teacherId: s.teacherId }));
      expect(await tx.savepoint(call).then(() => 'ok', errorCode)).toBe('42501');
    });
  });

  test('a disabled book is hidden, and its old page marks keep its id', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      const id = s.books['للجميع'] ?? '';
      await saveMark(tx, s);
      await tx`update public.lesson_books set enabled = false where id = ${id}`;
      expect(await titlesAs(tx, { s, uid: s.teacher })).toEqual(['مختار لي', 'كتابي']);
      const marks = await as(
        tx,
        s.teacher,
        () => tx<{ book_id: string }[]>`select book_id
        from public.lesson_page_marks where lesson_id = ${s.lessonId}`,
      );
      expect(marks).toEqual([{ book_id: id }]);
    });
  });

  test('a status change and an assignment each enqueue lesson_book.updated', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      const id = s.books['قيد التجهيز'] ?? '';
      const count = async () => {
        const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.domain_events
          where kind = 'lesson_book.updated' and payload = ${tx.json({ book_id: id })}`;
        return n?.n ?? 0;
      };
      const seeded = await count();
      await tx`update public.lesson_books set status = 'ready', page_count = 3 where id = ${id}`;
      const teachers = tx.array([s.teacherId]);
      await tx`select public.assign_lesson_book(${id}, 'chosen', ${teachers}::uuid[])`;
      expect(await count()).toBe(seeded + 2);
      const own = s.books['كتابي'] ?? '';
      const reassign = () =>
        tx`select public.assign_lesson_book(${own}, 'all_teachers', '{}'::uuid[])`;
      const failure = await tx.savepoint(reassign).then(
        () => '',
        (e: unknown) => String(e),
      );
      expect(failure).toContain('book_is_own');
    });
  });
});
