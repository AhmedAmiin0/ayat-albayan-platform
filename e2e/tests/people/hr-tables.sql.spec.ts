import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { ownStaff, refusal, staff, teacher } from '../../support/people/hr';

// The staff tables' own checks (docs/81-hr.md §6). Rolled back.

const contract = (tx: Tx, input: { member: string; from: string; until: string | null }) =>
  tx`insert into public.staff_contracts (member_id, kind, from_day, until_day)
    values (${input.member}, ${input.until === null ? 'open' : 'fixed'}, ${input.from},
      ${input.until})`;

test.describe('staff tables', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('two contracts of one person never share a day, not even the last one', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'سلمى تجربة');
      const other = await ownStaff(tx, 'هدى تجربة');
      const add = (from: string, until: string | null, who = member) =>
        refusal(tx, () => contract(tx, { member: who, from, until }));
      expect(await add('2027-01-01', '2027-06-30')).toBe('ok');
      expect(await add('2027-06-30', '2027-12-31')).toBe('staff_contracts_no_overlap');
      expect(await add('2026-12-01', null)).toBe('staff_contracts_no_overlap');
      expect(await add('2027-03-01', '2027-03-02', other)).toBe('ok');
      expect(await add('2027-07-01', null)).toBe('ok');
      expect(await add('2030-01-01', '2030-02-01')).toBe('staff_contracts_no_overlap');
    });
  });

  test('a fixed contract needs its last day, on or after the first', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'سلمى تجربة');
      const noEnd = () => tx`insert into public.staff_contracts (member_id, kind, from_day)
        values (${member}, 'fixed', '2027-01-01')`;
      expect(await refusal(tx, noEnd)).toBe('staff_contracts_fixed_check');
      const backwards = () => contract(tx, { member, from: '2027-02-01', until: '2027-01-31' });
      expect(await refusal(tx, backwards)).toBe('staff_contracts_days_check');
    });
  });

  test('a name is typed exactly when the person has no teacher and no login', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-own-name', role: 'sales' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة' });
      const named = (column: 'teacher_id' | 'profile_id', id: string) =>
        refusal(
          tx,
          () => tx`insert into public.staff_members ${tx({ own_name: 'اسم آخر', [column]: id })}`,
        );
      expect(await named('teacher_id', teacherId)).toBe('staff_members_own_name_check');
      expect(await named('profile_id', login)).toBe('staff_members_own_name_check');
      const nameless = () => tx`insert into public.staff_members (job_title) values ('محاسبة')`;
      expect(await refusal(tx, nameless)).toBe('staff_members_own_name_check');
      expect(await refusal(tx, () => staff(tx, { login }))).toBe('ok');
    });
  });

  test('a department name is one name, whatever its case and spaces', async () => {
    await rolledBack(async (tx) => {
      const add = (name: string) =>
        refusal(tx, () => tx`insert into public.staff_departments (name) values (${name})`);
      expect(await add('Quran Team E2E')).toBe('ok');
      expect(await add(' quran  teame2e ')).toBe('staff_departments_name_key');
      expect(await add('   ')).toBe('staff_departments_name_check');
    });
  });

  test('reminder days are at most five, falling, and within a year', async () => {
    await rolledBack(async (tx) => {
      const add = (days: number[]) =>
        refusal(
          tx,
          () => tx`insert into public.staff_paper_kinds (name_ar, remind_days)
            values (${`نوع ${days.join('-')}`}, ${days}::integer[])`,
        );
      for (const days of [[], [30], [90, 30, 7, 1, 0]]) expect(await add(days)).toBe('ok');
      expect(await add([7, 30])).toBe('staff_paper_kinds_remind_order_check');
      expect(await add([30, 30])).toBe('staff_paper_kinds_remind_order_check');
      expect(await add([6, 5, 4, 3, 2, 1])).toBe('staff_paper_kinds_remind_check');
      expect(await add([366])).toBe('staff_paper_kinds_remind_check');
      expect(await add([-1])).toBe('staff_paper_kinds_remind_check');
    });
  });
});
