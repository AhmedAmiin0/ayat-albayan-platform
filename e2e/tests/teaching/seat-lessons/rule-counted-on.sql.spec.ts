import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childOf, lessonOn, seatRule } from '../../../support/teaching/seat-lessons';
import { e2eTeacher, FAR, outcome } from '../../../support/teaching/teacher-clash';

// Migration 20261230000110: what a rule's lessons are counted on, and the number of a lesson in
// its series.

const DAY = 86_400_000;

test.describe('a rule counted on a seat', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a rule written without a mark is counted on the package and has no series', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const [row] = await tx`insert into public.schedule_rules
        (teacher_id, duration_min, start_time_local, tz, byday, starts_on)
        values (${t.id}, 45, '17:00', 'Asia/Riyadh', '{1}', current_date)
        returning counted_on, series_id`;
      expect(row).toEqual({ counted_on: 'package', series_id: null });
    });
  });

  test('a seat rule needs its series, one way of pay at most, and a known mark', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const { id } = await seatRule(tx, { teacher: t.id });
      const set = (column: string, value: string | number) => {
        const change = { [column]: value };
        return outcome(
          tx,
          (sp) => sp`update public.schedule_rules set ${sp(change)} where id = ${id}`,
        );
      };
      expect(
        await outcome(
          tx,
          (sp) => sp`insert into public.schedule_rules
        (teacher_id, duration_min, start_time_local, tz, byday, starts_on, counted_on)
        values (${t.id}, 45, '17:00', 'Asia/Riyadh', '{1}', current_date, 'seat')`,
        ),
      ).toContain('23514');
      expect(
        await outcome(tx, (sp) => seatRule(sp, { teacher: t.id, payFixed: 5000, payHead: 900 })),
      ).toContain('23514');
      expect(await set('pay_fixed_minor', -1)).toContain('23514');
      expect(await set('series_title', 'م'.repeat(81))).toContain('23514');
      expect(await set('series_title', 'م'.repeat(80))).toBe('ok');
    });
  });

  test('the mark and the series never change after the insert', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const seat = await seatRule(tx, { teacher: t.id });
      const other = await seatRule(tx, { teacher: t.id });
      expect(
        await outcome(
          tx,
          (sp) => sp`update public.schedule_rules set counted_on = 'package'
        where id = ${seat.id}`,
        ),
      ).toBe('P0001 series_fixed');
      expect(
        await outcome(
          tx,
          (sp) => sp`update public.schedule_rules set series_id = ${other.series}
        where id = ${seat.id}`,
        ),
      ).toBe('P0001 series_fixed');
      expect(
        await outcome(
          tx,
          (sp) => sp`update public.schedule_rules set status = 'ended',
        counted_on = 'seat', series_id = ${seat.series} where id = ${seat.id}`,
        ),
      ).toBe('ok');
    });
  });

  test('a lesson has its number in the series; a cancelled or moved one has none', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const child = await childOf(tx);
      const { id: rule, series } = await seatRule(tx, { teacher: t.id });
      const on = (day: number, status: string) =>
        lessonOn(tx, { rule, teacher: t.id, at: FAR + day * DAY, children: [child], status });
      const first = await on(0, 'completed');
      await on(1, 'cancelled_by_teacher');
      await on(2, 'rescheduled');
      const second = await on(3, 'no_show');
      const third = await on(4, 'scheduled');
      const rows = await tx<{ lesson_id: string; n: number }[]>`select lesson_id, n
        from public.v_series_lessons where series_id = ${series} order by n`;
      expect(rows.map((r) => [r.lesson_id, r.n])).toEqual([
        [first, 1],
        [second, 2],
        [third, 3],
      ]);
    });
  });
});
