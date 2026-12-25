import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { giveLogin, ownStaff, staff, teacher } from '../../support/people/hr';
import { contract } from '../../support/people/hr-records';

// staff_member.changed (docs/81-hr-plan.md): the outbox and the one nudge a transaction. The stack
// runs without the Realtime service, so staff_live_send is replaced inside the rolled-back
// transaction by one that records what it is handed. Rolled back.

interface Told {
  kind: string;
  payload: Record<string, unknown>;
}

const recordNudges = (tx: Tx) =>
  tx.unsafe(`create temp table staff_told (id serial, kind text, payload jsonb) on commit drop;
    create or replace function public.staff_live_send(p_kind text, p_payload jsonb) returns void
      language sql set search_path = '' as $$
        insert into pg_temp.staff_told (kind, payload) values (p_kind, p_payload) $$;`);

const nudges = (tx: Tx) => tx<Told[]>`select kind, payload from pg_temp.staff_told order by id`;

const eventsOf = async (tx: Tx, member: string): Promise<number> => {
  const [row] = await tx<{ n: number }[]>`select count(*)::int as n from public.domain_events
    where kind = 'staff_member.changed' and payload = ${tx.json({ member_id: member })}::jsonb`;
  return row?.n ?? 0;
};

test.describe('a changed staff file is told', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('once a person and transaction in the outbox, and one nudge for all', async () => {
    await rolledBack(async (tx) => {
      await recordNudges(tx);
      const first = await ownStaff(tx, 'الأولى');
      const second = await ownStaff(tx, 'الثانية');
      await contract(tx, { member: first, from: '2026-01-01' });
      expect([await eventsOf(tx, first), await eventsOf(tx, second)]).toEqual([1, 1]);
      expect([...(await nudges(tx))]).toEqual([
        { kind: 'staff_member.changed', payload: { member_id: first } },
      ]);
    });
  });

  test('a login the teacher gets, and a deleted row, are told as well', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-told', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة' });
      const member = await staff(tx, { teacher: teacherId });
      const forget = () => tx`delete from public.domain_events where kind = 'staff_member.changed'`;
      await forget();
      await giveLogin(tx, { teacher: teacherId, login });
      expect(await eventsOf(tx, member)).toBe(1);
      await forget();
      await tx`delete from public.staff_members where id = ${member}`;
      expect(await eventsOf(tx, member)).toBe(1);
    });
  });

  test('only the holders of a right to the staff file join the topic', async () => {
    await rolledBack(async (tx) => {
      const joins = async (who: string) => {
        const [row] = await as(
          tx,
          who,
          () => tx<{ ok: boolean }[]>`select public.staff_live_reader() as ok`,
        );
        // the guard on profiles lets only the API change a role: no signed-in person stays set
        await tx`select set_config('request.jwt.claims', '', true)`;
        return row?.ok;
      };
      const holder = await staffUser(tx, { tag: 'hr-holder', role: 'sales' });
      const [role] = await tx<{ id: string }[]>`insert into public.roles (key, name_ar, base_role)
        values ('hr-papers-only', 'أوراق الموظفين', 'sales') returning id`;
      await tx`insert into public.role_permissions (role_id, permission)
        values (${role?.id ?? ''}, 'staff.papers')`;
      const onStaff = await staffUser(tx, { tag: 'hr-on-staff', role: 'teacher' });
      await staff(tx, { login: onStaff });
      expect(await joins(holder)).toBe(false);
      await tx`update public.profiles set role_id = ${role?.id ?? ''} where id = ${holder}`;
      expect(await joins(holder)).toBe(true);
      expect(await joins(await userId(tx, USERS.admin.email))).toBe(true);
      expect(await joins(onStaff)).toBe(false);
      await tx`update public.profiles set disabled_at = now() where id = ${holder}`;
      expect(await joins(holder)).toBe(false);
    });
  });
});
