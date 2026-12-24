import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childRow, ruleRow, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';
import { outcome } from '../../../support/teaching/teacher-clash';

// Migration 20261230000110: what the database itself keeps apart, whoever writes.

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

  test('nobody signed in reads the series or asks the two new functions', async () => {
    await rolledBack(async (tx) => {
      const rows = await tx`select r.name,
          has_table_privilege(r.name, 'public.v_series_lessons', 'select') as series,
          has_function_privilege(r.name, 'public.unwritten_rule_clash(jsonb)', 'execute') as clash,
          has_function_privilege(r.name, 'public.rule_pay_for(uuid, uuid)', 'execute') as pay
        from (values ('anon'), ('authenticated'), ('service_role')) r(name) order by r.name`;
      const [shut, open] = [
        { series: false, clash: false, pay: false },
        { series: true, clash: true, pay: true },
      ];
      expect([...rows]).toEqual([
        { name: 'anon', ...shut },
        { name: 'authenticated', ...shut },
        { name: 'service_role', ...open },
      ]);
    });
  });
});
