import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { randomUUID } from 'node:crypto';
import { earningOf } from '../../../support/finance/earnings';
import { moment } from '../../../support/teaching/lesson-rows';
import { generated, moneyOf, place, sharedWorld } from '../../../support/teaching/lesson-places';

// R-SCH-13, migration 20261230000100: a place that does not count stays free whoever writes the
// lesson next; every other place counts as before.

const FREE = { counted: false, chargeable: false };
const COUNTS = { counted: true, chargeable: true };

test.describe('a place that does not count on the package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an outcome or a report never makes it count; the first student pays as before', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { counted: false });
      const [lesson] = w.lessons;
      const change = { id: lesson, from_status: 'scheduled', to_status: 'completed' };
      const changes = [{ ...change, attendance: 'on_time', chargeable: true }];
      await tx`select public.apply_lesson_changes(${tx.json({ actor: w.actor, changes })})`;
      expect(await moneyOf(tx, lesson, w.added)).toEqual(FREE);
      expect(await moneyOf(tx, lesson, w.first)).toEqual(COUNTS);
    });
  });

  test('the lessons made later stay free; a moved one too', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining', counted: false });
      const later = (await generated(tx, w.rule, 28)) ?? '';
      expect(await moneyOf(tx, later, w.added)).toEqual(FREE);
      expect(await moneyOf(tx, later, w.first)).toEqual(COUNTS);
      const id = randomUUID();
      const from = { id: w.lessons[0], from_status: 'scheduled', to_status: 'rescheduled' };
      const to = {
        ...{ id, rule_id: w.rule, teacher_id: w.teacher, student_ids: [w.first, w.added] },
        ...{
          starts_at: await moment(tx, '8 days'),
          ends_at: await moment(tx, '8 days 45 minutes'),
        },
        rescheduled_from_id: w.lessons[0],
      };
      const move = { actor: w.actor, changes: [{ ...from, chargeable: false }], lessons: [to] };
      await tx`select public.apply_lesson_changes(${tx.json(move)})`;
      expect(await moneyOf(tx, id, w.added)).toEqual(FREE);
      expect(await moneyOf(tx, id, w.first)).toEqual(COUNTS);
    });
  });

  test('a single free place keeps its choice when the lesson moves', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { counted: false });
      const [moved] = await tx<{ id: string }[]>`insert into public.lessons
        (rule_id, teacher_id, starts_at, ends_at, rescheduled_from_id)
        select rule_id, teacher_id, starts_at + interval '1 day', ends_at + interval '1 day', id
          from public.lessons where id = ${w.lessons[0]} returning id`;
      const id = moved?.id ?? '';
      await tx`insert into public.lesson_students (lesson_id, student_id)
        select ${id}, unnest(${[w.first, w.added]}::uuid[])`;
      expect(await moneyOf(tx, id, w.added)).toEqual(FREE);
      expect(await moneyOf(tx, id, w.first)).toEqual(COUNTS);
    });
  });

  test('a rule that replaces the shared one keeps each choice', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining', counted: false });
      const id = randomUUID();
      const [day] = await tx<{ on: string }[]>`select (current_date + 7)::text as on`;
      const rule = {
        ...{ id, teacher_id: w.teacher, duration_min: 45, start_time_local: '05:00' },
        ...{ tz: 'Asia/Riyadh', byday: [1], starts_on: day?.on, student_ids: [w.first, w.added] },
      };
      const p = { actor: w.actor, end_rule: { id: w.rule, ends_on: day?.on }, new_rule: rule };
      await tx`select public.apply_lesson_changes(${tx.json(p)})`;
      const rows = await tx<
        { child: string; counted: boolean }[]
      >`select student_id as child, counted
        from public.schedule_rule_students where rule_id = ${id}`;
      expect(Object.fromEntries(rows.map((r) => [r.child, r.counted]))).toEqual({
        [w.first]: true,
        [w.added]: false,
      });
    });
  });

  test('the teacher is paid once for the lesson, whoever is added to it', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      const [lesson] = w.lessons;
      await tx`update public.lessons set status = 'completed' where id = ${lesson}`;
      await tx`select public.sync_teacher_earning(${lesson})`;
      expect(await earningOf(tx, lesson)).toMatchObject({ minutes: 45, amount: '70.00' });
      const [paid] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.teacher_session_earnings where lesson_id = ${lesson}`;
      expect(paid?.n).toBe(1);
    });
  });
});
