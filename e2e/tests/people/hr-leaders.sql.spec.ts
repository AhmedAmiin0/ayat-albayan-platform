import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { gate, secondSession } from '../../support/messaging/crm-contacts/race';
import { leads, ownStaff, refusal } from '../../support/people/hr';

// No circle of leaders (staff_members_no_circle, docs/81-hr.md §3).

const CIRCLE = 'staff_leader_circle';
const RACERS = ['سباق المسؤولين أ', 'سباق المسؤولين ب'];

test.describe('leaders', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a circle of two, or at the end of a long chain, is refused', async () => {
    await rolledBack(async (tx) => {
      const top = await ownStaff(tx, 'أول السلسلة');
      let last = top;
      for (let i = 0; i < 40; i += 1) last = await ownStaff(tx, `حلقة وصل ${i}`, last);
      const lead = (member: string, by: string | null) =>
        refusal(tx, () => leads(tx, { member, by }));
      expect(await lead(top, last)).toBe(CIRCLE);
      expect(await lead(top, top)).toBe('staff_members_manager_check');
      const pair = await ownStaff(tx, 'اثنان', top);
      expect(await lead(top, pair)).toBe(CIRCLE);
      expect(await lead(last, null)).toBe('ok');
      expect(await lead(top, last)).toBe('ok');
    });
  });

  test('one update may turn a pair round', async () => {
    await rolledBack(async (tx) => {
      const one = await ownStaff(tx, 'المسؤولة');
      const two = await ownStaff(tx, 'الموظفة', one);
      const turn = () => tx`update public.staff_members
        set manager_id = case when id = ${one} then ${two}::uuid end
        where id in (${one}, ${two})`;
      expect(await refusal(tx, turn)).toBe('ok');
    });
  });

  // Two real sessions, so the rows are committed and removed at the end.
  test('of two halves of a circle written at once, the second is refused', async () => {
    await withSql(async (sql) => {
      const drop = async () => {
        await sql`update public.staff_members set manager_id = null where own_name in ${sql(RACERS)}`;
        await sql`delete from public.staff_members where own_name in ${sql(RACERS)}`;
      };
      await drop();
      try {
        const [a = '', b = ''] = [
          await ownStaff(sql, RACERS[0] ?? ''),
          await ownStaff(sql, RACERS[1] ?? ''),
        ];
        const written = gate();
        const go = gate();
        const one = sql.begin(async (tx) => {
          await leads(tx, { member: a, by: b });
          written.open();
          await go.wait;
        });
        await written.wait;
        let second = '';
        const two = secondSession(async (tx) => {
          second = await refusal(tx, () => leads(tx, { member: b, by: a }));
        });
        await two.blocked();
        go.open();
        await Promise.all([one, two.run]);
        expect(second).toBe(CIRCLE);
      } finally {
        await drop();
      }
    });
  });
});
