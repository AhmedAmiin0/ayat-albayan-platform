import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { ownStaff, staff } from '../../support/people/hr';
import { kindOf, paper, replaces } from '../../support/people/hr-papers';
import { asApi, contract, endedOn } from '../../support/people/hr-records';

// What the reminder job reads: staff_papers_ending and profiles_holding (docs/83-hr.md §6). The
// database holds other specs' rows too, so only the people written here are looked at. Rolled back.

const SOON = '2027-03-10';
const LATER = '2027-12-31';

interface Ending {
  profile_id: string | null;
  owner: { ended_on: string | null };
  papers: { id: string; valid_until: string }[];
  contracts: { id: string; from_day: string; until_day: string }[];
}

/** Everybody with something that ends in the first quarter of 2027. */
const ending = async (tx: Tx): Promise<Ending[]> => {
  const [row] = await asApi(
    tx,
    () => tx<{ all: Ending[] }[]>`
      select public.staff_papers_ending('2027-01-01', '2027-03-31') as all`,
  );
  return row?.all ?? [];
};

const holders = async (tx: Tx, key: string): Promise<string[]> => {
  const [row] = await asApi(
    tx,
    () => tx<{ ids: string[] }[]>`select public.profiles_holding(${key}) as ids`,
  );
  return row?.ids ?? [];
};

async function roleWith(tx: Tx, permission: string): Promise<string> {
  const [role] = await tx<{ id: string }[]>`insert into public.roles (key, name_ar, base_role)
    values ('hr-holder-role', 'أوراق الموظفين', 'sales') returning id`;
  if (!role) throw new Error('role not written');
  await tx`insert into public.role_permissions (role_id, permission)
    values (${role.id}, ${permission})`;
  return role.id;
}

test.describe('what the reminders are worked out from', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the live accepted papers and the contracts of these days, a person each', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-ending', role: 'teacher' });
      const member = await staff(tx, { login });
      const kind = await kindOf(tx, 'identity');
      const ends = await paper(tx, { member, kind, until: SOON });
      const held = await contract(tx, { member, from: '2026-01-01', until: SOON });
      const other = await kindOf(tx, 'residence');
      const old = await paper(tx, { member, kind: other, until: SOON });
      await replaces(tx, { old, by: await paper(tx, { member, kind: other, until: LATER }) });
      await paper(tx, { member, kind, until: SOON, waiting: true });
      const gone = await paper(tx, { member, kind, until: SOON });
      await tx`update public.staff_papers set deleted_at = now() where id = ${gone}`;
      const mine = (await ending(tx)).filter((row) => row.profile_id === login);
      expect(mine).toHaveLength(1);
      expect(mine[0]?.papers.map(({ id, valid_until }) => [id, valid_until])).toEqual([
        [ends, SOON],
      ]);
      expect(mine[0]?.contracts).toEqual([{ id: held, from_day: '2026-01-01', until_day: SOON }]);
      await endedOn(tx, { member, day: '2027-02-01' });
      const left = (await ending(tx)).find((row) => row.profile_id === login);
      expect(left?.owner).toEqual({ ended_on: '2027-02-01' });
    });
  });

  test('what is renewed already is left out', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-renewed', role: 'teacher' });
      const member = await staff(tx, { login });
      const mine = async () => (await ending(tx)).find((row) => row.profile_id === login);
      const kind = await kindOf(tx, 'identity');
      const first = await contract(tx, { member, from: '2026-01-01', until: SOON });
      const old = await paper(tx, { member, kind, until: SOON });
      const waits = await paper(tx, { member, kind, until: LATER, waiting: true });
      expect((await mine())?.papers.map(({ id }) => id)).toEqual([old]);
      expect((await mine())?.contracts.map(({ id }) => id)).toEqual([first]);
      await tx`update public.staff_papers set accepted_at = now() where id = ${waits}`;
      expect((await mine())?.papers).toEqual([]);
      await contract(tx, { member, from: '2027-03-11' });
      expect(await mine()).toBeUndefined();
    });
  });

  test('a paper without a last day renews none, and a contract after a gap follows none', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-not-renewed', role: 'teacher' });
      const member = await staff(tx, { login });
      const mine = async () => (await ending(tx)).find((row) => row.profile_id === login);
      const kind = await kindOf(tx, 'identity');
      const passport = await paper(tx, { member, kind, until: SOON });
      await paper(tx, { member, kind });
      expect((await mine())?.papers.map(({ id }) => id)).toEqual([passport]);
      const first = await contract(tx, { member, from: '2026-01-01', until: SOON });
      await contract(tx, { member, from: '2027-03-12' });
      expect((await mine())?.contracts.map(({ id }) => id)).toEqual([first]);
    });
  });

  test('a person with nothing that ends is not read at all', async () => {
    await rolledBack(async (tx) => {
      const before = (await ending(tx)).length;
      const member = await ownStaff(tx, 'سلمى تجربة');
      await paper(tx, { member, kind: await kindOf(tx, 'identity'), until: LATER });
      expect(await ending(tx)).toHaveLength(before);
    });
  });

  test('a key is held by the system admin, a role that lists it, and no disabled login', async () => {
    await rolledBack(async (tx) => {
      const key = 'staff.papers';
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'hr-holder', role: 'sales' });
      expect(await holders(tx, key)).toContain(admin);
      expect(await holders(tx, key)).not.toContain(sales);
      const role = await roleWith(tx, key);
      await tx`update public.profiles set role_id = ${role} where id = ${sales}`;
      expect(await holders(tx, key)).toContain(sales);
      expect(await holders(tx, 'staff.read')).not.toContain(sales);
      await tx`update public.profiles set disabled_at = now() where id = ${sales}`;
      expect(await holders(tx, key)).not.toContain(sales);
    });
  });
});
