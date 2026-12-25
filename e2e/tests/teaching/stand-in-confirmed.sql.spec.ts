import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { BASE, HOUR } from '../../support/edit-time';
import { refusal, teacher } from '../../support/people/hr';
import { lessonAt, moveLesson, stateOf } from '../../support/teaching/stand-in';

// keep_confirmed of apply_lesson_changes (migration stand_in_apply, docs/81-hr.md §5.4): a
// confirmed lesson stays confirmed with its stand-in, only at the same start and only when the
// same call closes it from «confirmed». Rolled back; database only.

const OPEN = { status: 'scheduled', confirmed_at: null, confirmed_by: null };

async function seed(tx: Tx) {
  const admin = await userId(tx, USERS.admin.email);
  const regular = await teacher(tx, { name: 'معلمة الحلقة' });
  const other = await teacher(tx, { name: 'المعلمة البديلة' });
  const confirmed = () =>
    lessonAt(tx, { teacher: regular, at: BASE, status: 'confirmed', confirmedBy: admin });
  return { admin, regular, other, confirmed };
}

test.describe('a stand-in and the confirmation', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('same start, closed from confirmed: it stays confirmed, by the same person', async () => {
    await rolledBack(async (tx) => {
      const { admin, other, confirmed } = await seed(tx);
      const lesson = await confirmed();
      const was = await stateOf(tx, lesson);
      const id = await moveLesson(tx, {
        lesson,
        fromStatus: 'confirmed',
        teacher: other,
        at: BASE,
        keepConfirmed: true,
      });
      expect(was.teacher_confirmed_at).not.toBeNull();
      expect(await stateOf(tx, id)).toMatchObject({
        status: 'confirmed',
        confirmed_at: was.confirmed_at,
        confirmed_by: admin,
        teacher_confirmed_at: null,
      });
      expect((await stateOf(tx, lesson)).status).toBe('rescheduled');
    });
  });

  test('another start: a confirmation is for one hour, so it waits for a new one', async () => {
    await rolledBack(async (tx) => {
      const { other, confirmed } = await seed(tx);
      const id = await moveLesson(tx, {
        lesson: await confirmed(),
        fromStatus: 'confirmed',
        teacher: other,
        at: BASE + HOUR,
        keepConfirmed: true,
      });
      expect(await stateOf(tx, id)).toMatchObject(OPEN);
    });
  });

  test('closed from scheduled, or not closed by this call: nothing to keep', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, confirmed } = await seed(tx);
      const scheduled = await lessonAt(tx, { teacher: regular, at: BASE + 3 * HOUR });
      const ask = { teacher: other, keepConfirmed: true };
      const first = await moveLesson(tx, {
        ...ask,
        lesson: scheduled,
        fromStatus: 'scheduled',
        at: BASE + 3 * HOUR,
      });
      expect(await stateOf(tx, first)).toMatchObject(OPEN);
      const second = await moveLesson(tx, {
        ...ask,
        lesson: await confirmed(),
        fromStatus: null,
        at: BASE,
      });
      expect(await stateOf(tx, second)).toMatchObject(OPEN);
    });
  });

  test('without the key the new row is scheduled, as before', async () => {
    await rolledBack(async (tx) => {
      const { other, confirmed } = await seed(tx);
      const id = await moveLesson(tx, {
        lesson: await confirmed(),
        fromStatus: 'confirmed',
        teacher: other,
        at: BASE,
      });
      expect(await stateOf(tx, id)).toMatchObject(OPEN);
    });
  });

  test('a lesson decided meanwhile: the second decision is refused and writes nothing', async () => {
    await rolledBack(async (tx) => {
      const { regular, other, confirmed } = await seed(tx);
      const lesson = await confirmed();
      const third = await teacher(tx, { name: 'معلمة ثالثة' });
      const give = (to: string) =>
        moveLesson(tx, {
          lesson,
          fromStatus: 'confirmed',
          teacher: to,
          at: BASE,
          keepConfirmed: true,
          standInFor: regular,
        });
      await give(other);
      expect(await refusal(tx, () => give(third))).toBe('invalid_transition');
      const [row] = await tx<{ n: number }[]>`select count(*)::int as n from public.lessons
        where rescheduled_from_id = ${lesson}`;
      expect(row?.n).toBe(1);
    });
  });
});
