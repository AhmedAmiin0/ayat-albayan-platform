import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childOf, lessonOn, packageOf, seatRule } from '../../../support/teaching/seat-lessons';
import { e2eTeacher } from '../../../support/teaching/teacher-clash';

// Migration 20261230000120: lessons counted on a seat never move a number of the private package.

const DAY = 86_400_000;
const HOUR = 3_600_000;
const NOW = Math.floor(Date.now() / HOUR) * HOUR;
const OUTCOMES = ['completed', 'late', 'no_show', 'excused', 'cancelled_by_admin', 'scheduled'];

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

async function paidChild(tx: Tx) {
  const teacher = (await e2eTeacher(tx)).id;
  const child = await childOf(tx, teacher);
  await packageOf(tx, { child, total: 8, used: 0 });
  for (const day of [9, 6, 3])
    await lessonOn(tx, {
      rule: null,
      teacher,
      at: NOW - day * DAY,
      children: [child],
      status: 'completed',
    });
  for (const day of [4, 5, 6, 7, 8])
    await lessonOn(tx, { rule: null, teacher, at: NOW + day * DAY, children: [child] });
  return { teacher, child };
}

test.describe('a seat never touches the private package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('twelve group lessons with every outcome change no balance, count or lesson number', async () => {
    await rolledBack(async (tx) => {
      const { teacher, child } = await paidChild(tx);
      const before = await numbers(tx, child);
      expect(before).toContain('"lessons_used": 3');
      expect(before).not.toContain('"projected_end_at": null');
      const { id: rule } = await seatRule(tx, { teacher });
      for (const [i, status] of [...OUTCOMES, ...OUTCOMES].entries())
        await lessonOn(tx, {
          rule,
          teacher,
          at: NOW - (i + 1) * DAY + 2 * HOUR,
          children: [child],
          status,
        });
      await lessonOn(tx, { rule, teacher, at: NOW + DAY, children: [child], status: 'confirmed' });
      expect(await numbers(tx, child)).toBe(before);
    });
  });

  test('no writer can make a group lesson chargeable; a private one stays as written', async () => {
    await rolledBack(async (tx) => {
      const { teacher, child } = await paidChild(tx);
      const { id: rule } = await seatRule(tx, { teacher });
      const seat = await lessonOn(tx, { rule, teacher, at: NOW + DAY, children: [child] });
      const own = await lessonOn(tx, { rule: null, teacher, at: NOW + 2 * DAY, children: [child] });
      await tx`update public.lesson_students set chargeable = true where lesson_id in ${tx([seat, own])}`;
      const rows = await tx<
        { lesson_id: string; chargeable: boolean }[]
      >`select lesson_id, chargeable
        from public.lesson_students where lesson_id in ${tx([seat, own])}`;
      expect(Object.fromEntries(rows.map((r) => [r.lesson_id, r.chargeable]))).toEqual({
        [seat]: false,
        [own]: true,
      });
    });
  });

  test('pausing the private course leaves the only child of a group on its lesson', async () => {
    await rolledBack(async (tx) => {
      const { teacher, child } = await paidChild(tx);
      const { id: rule } = await seatRule(tx, { teacher });
      const seat = await lessonOn(tx, { rule, teacher, at: NOW + 2 * DAY, children: [child] });
      const own = await lessonOn(tx, { rule: null, teacher, at: NOW + 3 * DAY, children: [child] });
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
