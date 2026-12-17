import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seedWordMarks, sendReport, type WordMarksSeed } from '../../support/teaching/word-marks-seed';

// docs/73 «API and RLS» (migration 20261219000110), the second wall behind the API: no client
// writes a mark (only the service-role save function does), the lesson teacher and an admin read
// the lesson's marks, another teacher and another family read nothing, the student's guardian reads
// only once the report reached them, a replayed batch saves once and a reused key is refused.
// Rolled back; database only.

const KEY = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';

const insertAs = (tx: Tx, input: { s: WordMarksSeed; uid: string; word: string }) =>
  tx.savepoint(() =>
    as(tx, input.uid, () => tx`insert into public.lesson_word_marks
      (lesson_id, student_id, word, kind, marked_by)
      values (${input.s.lessonId}, ${input.s.studentId}, ${input.word}, 'mistake', ${input.uid})`),
  ).then(() => 'ok', errorCode);

const wordsAs = (tx: Tx, input: { s: WordMarksSeed; uid: string }) =>
  as(tx, input.uid, () => tx<{ word: string }[]>`select word from public.lesson_word_marks
    where lesson_id = ${input.s.lessonId} order by word`).then((rows) => rows.map((r) => r.word));

const save = (tx: Tx, s: WordMarksSeed, student = s.studentId) =>
  tx<{ saved: number; replayed: boolean }[]>`select * from public.save_word_marks(${KEY},
    ${s.lessonId}, ${student}, ${s.teacher},
    ${tx.json([{ word: '2:255:1', kind: 'mistake' }, { word: '2:255:3', kind: 'tajweed' }])})`;

test.describe('lesson_word_marks RLS (docs/73)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'database only: one run'));

  test('the lesson teacher reads but never writes directly; the admin reads', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      expect(await insertAs(tx, { s, uid: s.teacher, word: '1:1:1' })).toBe('42501');
      await save(tx, s);
      expect(await wordsAs(tx, { s, uid: s.teacher })).toEqual(['2:255:1', '2:255:3']);
      expect(await wordsAs(tx, { s, uid: s.admin })).toEqual(['2:255:1', '2:255:3']);
    });
  });

  test('another teacher may neither write nor read', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      expect(await insertAs(tx, { s, uid: s.otherTeacher, word: '1:1:2' })).toBe('42501');
      await save(tx, s);
      expect(await wordsAs(tx, { s, uid: s.otherTeacher })).toEqual([]);
    });
  });

  test('the guardian reads only once the report reached them, and never writes', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      await save(tx, s);
      expect(await wordsAs(tx, { s, uid: s.guardian })).toEqual([]);
      await sendReport(tx, s);
      expect(await wordsAs(tx, { s, uid: s.guardian })).toEqual(['2:255:1', '2:255:3']);
      expect(await insertAs(tx, { s, uid: s.guardian, word: '1:1:3' })).toBe('42501');
    });
  });

  test('another family reads nothing, even after the report was sent', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      await save(tx, s);
      await sendReport(tx, s);
      expect(await wordsAs(tx, { s, uid: s.otherGuardian })).toEqual([]);
    });
  });

  test('a replayed batch saves once and enqueues one event', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      expect(await save(tx, s)).toEqual([{ saved: 2, replayed: false }]);
      expect(await save(tx, s)).toEqual([{ saved: 2, replayed: true }]);
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.lesson_word_marks
        where lesson_id = ${s.lessonId}`;
      expect(n?.n).toBe(2);
      const events = await tx<{ kind: string }[]>`select kind from public.domain_events where id = ${KEY}`;
      expect(events).toEqual([{ kind: 'lesson.word_marks.saved' }]);
    });
  });

  test('a key reused for another student is refused, not replayed', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      await save(tx, s);
      const reuse = () => save(tx, s, s.otherStudentId);
      const failure = await tx.savepoint(reuse).then(() => null, (e: unknown) => String(e));
      expect(failure).toContain('word_mark_key_reused');
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.lesson_word_marks
        where student_id = ${s.otherStudentId}`;
      expect(n?.n).toBe(0);
    });
  });

  test('a client may not call the save function', async () => {
    await rolledBack(async (tx) => {
      const s = await seedWordMarks(tx);
      const code = await tx.savepoint(() => as(tx, s.teacher, () => save(tx, s))).then(() => 'ok', errorCode);
      expect(code).toBe('42501');
    });
  });
});
