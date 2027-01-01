import { expect, test } from '@playwright/test';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seedBooks, type BooksSeed } from '../../support/teaching/books-rls-seed';

// A teacher's own upload (audience owner, books.upload_own) is seen by that teacher alone: no
// other teacher, no family of their lessons and no assistant reads its row, the open rule refuses
// it to any other teacher's lesson (whose room is the only way a student reads pages), and the
// other teacher's room list leaves it out. Rolled back; database only.

const OWN = 'كتابي';

async function assistantLogin(tx: Tx): Promise<string> {
  const [u] = await tx<{ id: string }[]>`insert into auth.users (id, email)
    values (gen_random_uuid(), 'own-books-assistant@e2e.local') returning id`;
  if (!u) throw new Error('auth user not written');
  await tx`insert into public.profiles (id, role, full_name)
    values (${u.id}, 'assistant'::public.user_role, 'مساعد الاختبار')`;
  return u.id;
}

const seesOwn = (tx: Tx, input: { s: BooksSeed; uid: string }) =>
  as(
    tx,
    input.uid,
    () => tx<{ id: string }[]>`select id from public.lesson_books
      where id = ${input.s.books[OWN] ?? ''}`,
  ).then((rows) => rows.length === 1);

const mayOpen = (tx: Tx, input: { s: BooksSeed; teacherId: string }) =>
  tx<{ ok: boolean }[]>`select public.may_open_book(${input.s.books[OWN] ?? ''},
    ${input.teacherId}) as ok`.then((rows) => rows[0]?.ok === true);

test.describe("a teacher's own book (books.upload_own)", () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('only its uploader reads it: not another teacher, a family or an assistant', async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      const assistant = await assistantLogin(tx);
      const seen = {
        uploader: await seesOwn(tx, { s, uid: s.teacher }),
        otherTeacher: await seesOwn(tx, { s, uid: s.otherTeacher }),
        lessonGuardian: await seesOwn(tx, { s, uid: s.guardian }),
        otherGuardian: await seesOwn(tx, { s, uid: s.otherGuardian }),
        assistant: await seesOwn(tx, { s, uid: assistant }),
      };
      expect(seen).toEqual({
        uploader: true,
        otherTeacher: false,
        lessonGuardian: false,
        otherGuardian: false,
        assistant: false,
      });
    });
  });

  test("it opens only in its uploader's lessons; another teacher's room list leaves it out", async () => {
    await rolledBack(async (tx) => {
      const s = await seedBooks(tx);
      expect(await mayOpen(tx, { s, teacherId: s.teacherId })).toBe(true);
      expect(await mayOpen(tx, { s, teacherId: s.otherTeacherId })).toBe(false);
      const theirs = await tx<{ id: string }[]>`select id
        from public.lesson_room_books(${s.otherTeacherId})`;
      expect(theirs.map((r) => r.id)).not.toContain(s.books[OWN]);
    });
  });
});
