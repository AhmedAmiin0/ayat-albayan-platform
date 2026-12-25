import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  lessonStatuses,
  type LessonRow,
  moment,
  packageRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';

// R-GRP-03, migration 20261229000810: lessons counted on a seat never move a number of the private
// package.

/** Every number the package shows for one child, as one text to compare. */
async function numbers(tx: Tx, child: string): Promise<string> {
  const [row] = await tx<{ all: string }[]>`select jsonb_build_object(
    'lessons', (select jsonb_agg(to_jsonb(p) order by p.n) from public.v_package_lessons p
                 where p.student_id = ${child}),
    'balance', (select jsonb_agg(to_jsonb(b)) from public.v_subscription_balance b
                 where b.student_id = ${child}),
    'sequence', (select jsonb_agg(to_jsonb(q) order by q.seq) from public.v_lesson_sequence q
                  where q.student_id = ${child}))::text as all`;
  return row?.all ?? '';
}

/** A child in the middle of a private package: three lessons held, five booked. */
async function paidChild(tx: Tx) {
  const teacher = await teacherRow(tx);
  const child = await childRow(tx, { teacher });
  const on = async (offset: string, lesson: Partial<LessonRow> = {}) =>
    lessonRow(tx, { teacher, at: await moment(tx, offset), children: [child], ...lesson });
  await packageRow(tx, { child, startsIn: -30, total: 8 });
  for (const day of [9, 6, 3]) await on(`-${String(day)} days`, { status: 'completed' });
  for (const day of [4, 5, 6, 7, 8]) await on(`${String(day)} days`);
  const { id: rule } = await seatRule(tx, { teacher });
  return { child, on, rule };
}

test.describe('a seat never touches the private package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('group lessons of every status change no balance, count or lesson number', async () => {
    await rolledBack(async (tx) => {
      const { child, on, rule } = await paidChild(tx);
      const before = await numbers(tx, child);
      expect(before).toContain('"lessons_used": 3');
      expect(before).not.toContain('"projected_end_at": null');
      for (const [i, status] of (await lessonStatuses(tx)).entries())
        await on(`-${String(i + 1)} days 2 hours`, { rule, status });
      await on('1 day', { rule, status: 'confirmed' });
      expect(await numbers(tx, child)).toBe(before);
    });
  });

  test('no writer can make a group lesson chargeable; a private one stays as written', async () => {
    await rolledBack(async (tx) => {
      const { on, rule } = await paidChild(tx);
      const [seat, own] = [await on('1 day', { rule }), await on('2 days')];
      await tx`update public.lesson_students set chargeable = true where lesson_id in ${tx([seat, own])}`;
      const rows = await tx<
        { lesson: string; chargeable: boolean }[]
      >`select lesson_id as lesson, chargeable
        from public.lesson_students where lesson_id in ${tx([seat, own])}`;
      expect(Object.fromEntries(rows.map((r) => [r.lesson, r.chargeable]))).toEqual({
        [seat]: false,
        [own]: true,
      });
    });
  });

  test('pausing the private course leaves the only child of a group on its lesson', async () => {
    await rolledBack(async (tx) => {
      const { child, on, rule } = await paidChild(tx);
      const [seat, own] = [await on('2 days', { rule }), await on('3 days')];
      const pause = { student_id: child, actor: null, reason: 'سفر', until_date: null };
      await tx`select public.course_pause_start(${tx.json(pause)} || jsonb_build_object(
        'from_date', (now() at time zone 'Asia/Riyadh')::date))`;
      const rows = await tx<
        { id: string; status: string; on: boolean }[]
      >`select l.id, l.status::text,
        exists (select 1 from public.lesson_students ls where ls.lesson_id = l.id) as on
        from public.lessons l where l.id in ${tx([seat, own])}`;
      expect(Object.fromEntries(rows.map((r) => [r.id, [r.status, r.on]]))).toEqual({
        [seat]: ['scheduled', true],
        [own]: ['cancelled_by_admin', true],
      });
    });
  });
});
