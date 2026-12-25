import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childRow, packageRow, ruleRow, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';
import { outcome } from '../../../support/teaching/teacher-clash';

// R-GRP-01 and R-GRP-08, migrations 20261229000800 to 870: what the database itself keeps apart,
// whoever writes.

/** The functions these migrations write that the api asks, by itself or through another one. */
const CALLED = [
  'course_pause_window(uuid)',
  'teacher_student_ids(uuid)',
  'channel_teacher_ids(uuid)',
  'teacher_channel_student_ids(uuid)',
  'unwritten_rule_clash(jsonb)',
  'raise_teacher_clash(jsonb)',
  'rule_pay_for(uuid, uuid)',
  'submit_report(jsonb)',
];

test.describe('a package rule and a seat rule', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a package rule carries nothing of a series', async () => {
    await rolledBack(async (tx) => {
      const id = await ruleRow(tx, { teacher: await teacherRow(tx) });
      const fields = [{ series_title: 'دورة' }, { pay_fixed_minor: 5000 }, { pay_head_minor: 900 }];
      for (const change of fields)
        expect(
          await outcome(
            tx,
            (sp) => sp`update public.schedule_rules set ${sp(change)} where id = ${id}`,
          ),
        ).toContain('23514');
      const born = (series: string) =>
        outcome(
          tx,
          (sp) => sp`insert into public.schedule_rules
            (teacher_id, duration_min, start_time_local, tz, byday, starts_on, series_id)
            select teacher_id, duration_min, start_time_local, tz, byday, starts_on, ${series}
            from public.schedule_rules where id = ${id}`,
        );
      expect(await born(randomUUID())).toContain('23514');
    });
  });

  test('a rule with a child never turns into the rule of a group', async () => {
    await rolledBack(async (tx) => {
      const rule = await ruleRow(tx, { teacher: await teacherRow(tx) });
      await tx`insert into public.schedule_rule_students (rule_id, student_id)
        values (${rule}, ${await childRow(tx)})`;
      const turned = await outcome(
        tx,
        (sp) => sp`update public.schedule_rules
          set counted_on = 'seat', series_id = gen_random_uuid() where id = ${rule}`,
      );
      expect(turned).toBe('P0001 series_fixed');
    });
  });

  test('a seat rule stands on no package', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const { id } = await seatRule(tx, { teacher });
      const bought = await packageRow(tx, { child, startsIn: 0, total: 8 });
      for (const change of [{ package: '8' }, { subscription_id: bought }])
        expect(
          await outcome(
            tx,
            (sp) => sp`update public.schedule_rules set ${sp(change)} where id = ${id}`,
          ),
        ).toContain('23514');
    });
  });

  test('a seat rule takes no child of its own, a package rule does', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const plain = await ruleRow(tx, { teacher });
      const seat = await seatRule(tx, { teacher });
      const put = (rule: string) =>
        outcome(
          tx,
          (sp) => sp`insert into public.schedule_rule_students (rule_id, student_id)
        values (${rule}, ${child})`,
        );
      expect(await put(plain)).toBe('ok');
      expect(await put(seat.id)).toBe('P0001 series_rule');
      expect(
        await outcome(
          tx,
          (sp) => sp`update public.schedule_rule_students set rule_id = ${seat.id}
        where rule_id = ${plain}`,
        ),
      ).toBe('P0001 series_rule');
    });
  });

  test('nobody signed in reads the series', async () => {
    await rolledBack(async (tx) => {
      const rows = await tx`select r.name,
          has_table_privilege(r.name, 'public.v_series_lessons', 'select') as reads
        from (values ('anon'), ('authenticated'), ('service_role')) r(name) order by r.name`;
      expect([...rows]).toEqual([
        { name: 'anon', reads: false },
        { name: 'authenticated', reads: false },
        { name: 'service_role', reads: true },
      ]);
    });
  });

  test('nobody signed in calls a function a group changed', async () => {
    await rolledBack(async (tx) => {
      const mayCall = async (role: string, names: string[]) => {
        const rows = await tx<
          { name: string }[]
        >`select f.name from unnest(${names}::text[]) f(name)
          where has_function_privilege(${role}, 'public.' || f.name, 'execute')`;
        return rows.map((r) => r.name).sort();
      };
      const written = [...CALLED, 'sync_teacher_earning(uuid)'];
      expect(await mayCall('anon', written)).toEqual([]);
      expect(await mayCall('authenticated', written)).toEqual([]);
      expect(await mayCall('service_role', CALLED)).toEqual([...CALLED].sort());
    });
  });
});
