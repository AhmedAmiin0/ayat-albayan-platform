import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { gate, secondSession } from '../../support/messaging/crm-contacts/race';
import { department, joins, leads, ownStaff, refusal } from '../../support/people/hr';

// Who leads whom (staff_leader_of) and no circle, whichever side is written (docs/81-hr.md §4).

const CIRCLE = 'manager_circle';
const RACERS = { a: 'سباق المسؤولين أ', b: 'سباق المسؤولين ب' };

async function leaderOf(tx: Tx, member: string): Promise<string | null> {
  const [row] = await tx<{ id: string | null }[]>`select public.staff_leader_of(${member}) as id`;
  return row?.id ?? null;
}

const shownOf = async (tx: Tx, member: string) => {
  const [row] = await tx<{ manager_id: string | null; leader_id: string | null }[]>`
    select manager_id, leader_id from public.staff_people where id = ${member}`;
  return row;
};

const nameLeader = (tx: Tx, input: { department: string; leader: string | null }) =>
  tx`update public.staff_departments set leader_id = ${input.leader}
    where id = ${input.department}`;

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

  test('the leader is the named one, else the one of the department, never the person', async () => {
    await rolledBack(async (tx) => {
      const head = await ownStaff(tx, 'مسؤولة القسم');
      const named = await ownStaff(tx, 'مسؤولة بالاسم');
      const team = await department(tx, 'قسم تجربة', head);
      const person = await ownStaff(tx, 'موظفة');
      expect(await leaderOf(tx, person)).toBeNull();
      await joins(tx, { member: person, department: team });
      expect(await leaderOf(tx, person)).toBe(head);
      await leads(tx, { member: person, by: named });
      expect(await leaderOf(tx, person)).toBe(named);
      await joins(tx, { member: head, department: team });
      expect(await leaderOf(tx, head)).toBeNull();
    });
  });

  test('a staff row tells the own leader from the one of the department', async () => {
    await rolledBack(async (tx) => {
      const head = await ownStaff(tx, 'مسؤولة القسم');
      const person = await ownStaff(tx, 'موظفة');
      await joins(tx, { member: person, department: await department(tx, 'قسم تجربة', head) });
      expect(await shownOf(tx, person)).toEqual({ manager_id: null, leader_id: head });
      await leads(tx, { member: person, by: head });
      expect(await shownOf(tx, person)).toEqual({ manager_id: head, leader_id: head });
    });
  });

  test('a circle through a department is refused from all three sides', async () => {
    await rolledBack(async (tx) => {
      const head = await ownStaff(tx, 'مسؤولة القسم');
      const team = await department(tx, 'قسم تجربة', head);
      const person = await ownStaff(tx, 'موظفة');
      await joins(tx, { member: person, department: team });
      expect(await refusal(tx, () => leads(tx, { member: head, by: person }))).toBe(CIRCLE);

      const above = await ownStaff(tx, 'المديرة');
      await leads(tx, { member: head, by: above });
      const joining = () => joins(tx, { member: above, department: team });
      expect(await refusal(tx, joining)).toBe(CIRCLE);

      const below = await ownStaff(tx, 'مساعدة', person);
      const name = (leader: string | null) =>
        refusal(tx, () => nameLeader(tx, { department: team, leader }));
      expect(await name(below)).toBe(CIRCLE);
      expect(await name(person)).toBe('ok');
      expect(await name(null)).toBe('ok');
    });
  });

  // Two real sessions, so the rows are committed and removed at the end.
  test('of two halves of a circle written at once, the second is refused', async () => {
    await withSql(async (sql) => {
      const drop = async () => {
        const names = Object.values(RACERS);
        await sql`update public.staff_members set manager_id = null where own_name = any(${names})`;
        await sql`delete from public.staff_members where own_name = any(${names})`;
      };
      await drop();
      try {
        const a = await ownStaff(sql, RACERS.a);
        const b = await ownStaff(sql, RACERS.b);
        const written = gate();
        const go = gate();
        const one = sql.begin(async (tx) => {
          await leads(tx, { member: a, by: b });
          written.open();
          await go.wait;
        });
        await written.wait;
        const two = secondSession(async (tx) => {
          await leads(tx, { member: b, by: a });
        });
        const second = two.run.then(
          () => 'ok',
          (e: unknown) => (e instanceof Error ? e.message : 'error'),
        );
        await two.blocked();
        go.open();
        await one;
        expect(await second).toBe(CIRCLE);
      } finally {
        await drop();
      }
    });
  });
});
