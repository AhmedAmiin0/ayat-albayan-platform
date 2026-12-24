import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childRow, lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';
import { outcome } from '../../../support/teaching/teacher-clash';

// Migration 20261230000110: what a rule's lessons are counted on, and the number of a lesson in
// its series.

test.describe('a rule counted on a seat', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a rule written without a mark is counted on the package and has no series', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [row] = await tx`insert into public.schedule_rules
        (teacher_id, duration_min, start_time_local, tz, byday, starts_on)
        values (${teacher}, 45, '17:00', 'Asia/Riyadh', '{1}', current_date)
        returning counted_on, series_id`;
      expect(row).toEqual({ counted_on: 'package', series_id: null });
    });
  });

  test('a seat rule needs its series, one way of pay at most, and a known mark', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const { id } = await seatRule(tx, { teacher });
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
        values (${teacher}, 45, '17:00', 'Asia/Riyadh', '{1}', current_date, 'seat')`,
        ),
      ).toContain('23514');
      expect(
        await outcome(tx, (sp) => seatRule(sp, { teacher, payFixed: 5000, payHead: 900 })),
      ).toContain('23514');
      expect(await set('pay_fixed_minor', -1)).toContain('23514');
      expect(await set('series_title', 'م'.repeat(81))).toContain('23514');
      expect(await set('series_title', 'م'.repeat(80))).toBe('ok');
    });
  });

  test('the mark and the series never change after the insert', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const seat = await seatRule(tx, { teacher });
      const other = await seatRule(tx, { teacher });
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
      const teacher = await teacherRow(tx);
      const child = await childRow(tx);
      const { id: rule, series } = await seatRule(tx, { teacher });
      const on = async (offset: string, status: string) =>
        lessonRow(tx, { rule, teacher, at: await moment(tx, offset), children: [child], status });
      const third = await on('3 days', 'scheduled');
      const first = await on('-6 days', 'completed');
      await on('-5 days', 'cancelled_by_teacher');
      await on('-4 days', 'rescheduled');
      const second = await on('-3 days', 'no_show');
      const excused = await on('-2 days', 'excused');
      const rows = await tx<{ lesson_id: string; n: number }[]>`select lesson_id, n
        from public.v_series_lessons where series_id = ${series} order by n`;
      expect(rows.map((r) => [r.lesson_id, r.n])).toEqual([
        [first, 1],
        [second, 2],
        [excused, 3],
        [third, 4],
      ]);
    });
  });
});
