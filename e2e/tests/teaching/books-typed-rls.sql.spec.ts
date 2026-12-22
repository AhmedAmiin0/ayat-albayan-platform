import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seedBooks, type BooksSeed } from '../../support/teaching/books-rls-seed';
import { TUHFA, TYPED_SEED } from '../../support/teaching/typed-books';

// docs/74 Phase 2 (migrations 20261229000200, 20261229000210), run for real; each test runs the
// seed again, since resetDb empties every table. The seeded typed books are switched off, their
// text rows are read by admins only, a mark is a spot or a word (never both), the save stores a
// word once, and the old room list stays PDF only.

const KEY = '9a3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e52';

const textsAs = (tx: Tx, uid: string) =>
  as(tx, uid, () => tx<{ book_id: string }[]>`select book_id from public.lesson_book_texts`);

const saveWord = (tx: Tx, s: BooksSeed, mark: object) =>
  tx`select * from public.save_page_marks(${KEY}, ${s.lessonId}, ${s.studentId}, ${s.teacher},
    ${tx.json([{ id: KEY, book_id: TUHFA.id, page: 1, kind: 'mistake', ...mark }])})`;

const versionOf = async (tx: Tx): Promise<string> => {
  const [row] = await tx<{ version: string }[]>`select version from public.lesson_books
    where id = ${TUHFA.id}`;
  return row?.version ?? '';
};

test.describe('typed lesson books (docs/74 Phase 2)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the seeds are ready typed books, switched off, each with its text', async () => {
    await rolledBack(async (tx) => {
      await tx.unsafe(TYPED_SEED);
      const rows = await tx<{ kind: string; enabled: boolean; n: number }[]>`
        select b.kind, b.enabled, jsonb_array_length(t.body -> 'chapters') as n
        from public.lesson_books b join public.lesson_book_texts t
          on t.book_id = b.id and t.version = b.version
        where b.kind = 'text' order by b.id`;
      expect(rows).toEqual([
        { kind: 'text', enabled: false, n: 10 },
        { kind: 'text', enabled: false, n: 18 },
      ]);
    });
  });

  test('admins read the texts; a teacher and a family read none of them', async () => {
    await rolledBack(async (tx) => {
      await tx.unsafe(TYPED_SEED);
      const s = await seedBooks(tx);
      expect((await textsAs(tx, s.admin)).length).toBeGreaterThanOrEqual(2);
      expect(await textsAs(tx, s.teacher)).toEqual([]);
      expect(await textsAs(tx, s.guardian)).toEqual([]);
    });
  });

  test('a word mark saves once with its locator; a spot and a word at once is refused', async () => {
    await rolledBack(async (tx) => {
      await tx.unsafe(TYPED_SEED);
      const s = await seedBooks(tx);
      const book_version = await versionOf(tx);
      const word = { book_version, verse: 12, half: 1, word: 3, letter: 2 };
      await saveWord(tx, s, word);
      await saveWord(tx, s, word);
      const saved = await tx<{ verse: number; letter: number; x: number | null }[]>`
        select verse, letter, x from public.lesson_page_marks where id = ${KEY}`;
      expect(saved).toEqual([{ verse: 12, letter: 2, x: null }]);
      const both = () => tx`update public.lesson_page_marks set x = 0.5, y = 0.5 where id = ${KEY}`;
      expect(await tx.savepoint(both).then(() => 'ok', errorCode)).toBe('23514');
      const nowhere = () =>
        tx`update public.lesson_page_marks set verse = null, half = null, word = null
          where id = ${KEY}`;
      expect(await tx.savepoint(nowhere).then(() => 'ok', errorCode)).toBe('23514');
      const band = () =>
        tx`update public.lesson_page_marks set kind = 'highlight' where id = ${KEY}`;
      expect(await tx.savepoint(band).then(() => 'ok', errorCode)).toBe('23514');
    });
  });

  test('the old room list stays PDF only; the new one lists typed books once on', async () => {
    await rolledBack(async (tx) => {
      await tx.unsafe(TYPED_SEED);
      const s = await seedBooks(tx);
      await tx`update public.lesson_books set enabled = true where id = ${TUHFA.id}`;
      const old = await tx<{ id: string }[]>`select id from public.lesson_room_books(${s.teacherId})
        where id = ${TUHFA.id}`;
      expect(old).toEqual([]);
      const kinds = tx.array(['pdf', 'text']);
      const fresh = await tx<{ kind: string }[]>`select kind
        from public.lesson_room_books_of(${s.teacherId}, ${kinds}::text[]) where id = ${TUHFA.id}`;
      expect(fresh).toEqual([{ kind: 'text' }]);
    });
  });
});
