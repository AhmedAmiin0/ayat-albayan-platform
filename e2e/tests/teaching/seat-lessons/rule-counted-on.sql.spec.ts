import { expect, test } from '@playwright/test';
import { countedOnSchema } from '@ab/schedule';
import { rolledBack } from '../../../support/core/rls';
import { teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';
import { outcome } from '../../../support/teaching/teacher-clash';

// R-GRP-01, migration 20261229000800: what a rule's lessons are counted on. The number of a lesson
// in its series: series-numbers.sql.spec.ts.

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
      expect(await set('pay_fixed_minor', -1)).toContain('schedule_rules_pay_fixed_check');
      expect(await set('pay_head_minor', -1)).toContain('schedule_rules_pay_head_check');
      expect(await set('series_title', 'م'.repeat(81))).toContain('23514');
      expect(await set('series_title', 'م'.repeat(80))).toBe('ok');
    });
  });

  test('a rule takes the marks the code knows and no other word', async () => {
    await rolledBack(async (tx) => {
      const taken = await tx<{ word: string }[]>`select t.word[1] as word from pg_constraint c,
          regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''', 'g') t(word)
        where c.conname = 'schedule_rules_counted_on_check'`;
      expect(taken.map((t) => t.word).sort()).toEqual([...countedOnSchema.options].sort());
      const { id } = await seatRule(tx, { teacher: await teacherRow(tx) });
      const born = (mark: string) =>
        outcome(
          tx,
          (sp) => sp`insert into public.schedule_rules
            (teacher_id, duration_min, start_time_local, tz, byday, starts_on, counted_on, series_id)
            select teacher_id, duration_min, start_time_local, tz, byday, starts_on, ${mark}::text,
                   case when ${mark}::text <> 'package' then series_id end
            from public.schedule_rules where id = ${id}`,
        );
      for (const mark of countedOnSchema.options) expect(await born(mark), mark).toBe('ok');
      expect(await born('gift')).toContain('schedule_rules_counted_on_check');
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
});
