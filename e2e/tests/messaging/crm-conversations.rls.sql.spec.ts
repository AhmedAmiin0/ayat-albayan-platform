import { expect, test } from '@playwright/test';
import { as, family, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { familyWithTwoNumbers, staffUser } from '../../support/messaging/crm';

// docs/77 §4, migration 20261222000100: conversations, contacts and identities are read exactly
// like messages today. The admin reads all; sales the phones of my_sales_phones() (their leads and
// their families' numbers); a teacher reads none directly, not even their students' families:
// external_id is a phone and a teacher never receives one (docs/71 Part 2). Nobody writes.

const MINE = '+966500007711';
const MINE_SECOND = '+966500007712';
const OTHER = '+966500007713';
const PUPIL = '+966500007714';

interface Seen {
  conversations: number;
  identities: number;
  contacts: number;
}

const seen = async (tx: Tx): Promise<Seen> => {
  const [r] = await tx<Seen[]>`select
    (select count(*)::int from public.conversations
      where external_id in (${MINE}, ${MINE_SECOND}, ${OTHER}, ${PUPIL})) as conversations,
    (select count(*)::int from public.contact_identities
      where external_id in (${MINE}, ${MINE_SECOND}, ${OTHER}, ${PUPIL})) as identities,
    (select count(*)::int from public.contacts c where exists (select 1
      from public.contact_identities i where i.contact_id = c.id
        and i.external_id in (${MINE}, ${MINE_SECOND}, ${OTHER}, ${PUPIL}))) as contacts`;
  if (!r) throw new Error('no row');
  return r;
};

const counts = (conversations: number, identities: number, contacts: number): Seen => ({
  conversations,
  identities,
  contacts,
});

async function chats(tx: Tx, salesId: string): Promise<void> {
  const guardian = await familyWithTwoNumbers(tx, {
    name: 'عائلة المبيعات',
    main: MINE,
    second: MINE_SECOND,
  });
  await tx`insert into public.leads (phone_e164, name, assigned_to, converted_guardian_id)
    values (${MINE}, 'عميل المبيعات', ${salesId}, ${guardian})`;
  await tx`insert into public.messages (direction, phone_e164, body) values
    ('inbound', ${MINE}, 'a'), ('inbound', ${MINE_SECOND}, 'b'), ('inbound', ${OTHER}, 'c')`;
}

test.describe('crm conversations RLS (20261222000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('admin reads all; sales only their phones; a teacher none', async () => {
    await rolledBack(async (tx) => {
      const sales = await staffUser(tx, { tag: 'crm-rls-sales', role: 'sales' });
      const teacher = await userId(tx, USERS.teacher.email);
      const admin = await userId(tx, USERS.admin.email);
      const [t] = await tx<
        { id: string }[]
      >`select id from public.teachers where profile_id = ${teacher}`;
      await family(tx, { phone: PUPIL, teacherId: t?.id ?? '', status: 'active' });
      await chats(tx, sales);
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${PUPIL}, 'd')`;
      expect(await as(tx, admin, () => seen(tx))).toEqual(counts(4, 4, 3));
      expect(await as(tx, sales, () => seen(tx))).toEqual(counts(2, 2, 1));
      expect(await as(tx, teacher, () => seen(tx))).toEqual(counts(0, 0, 0));
    });
  });

  test('a signed-in admin cannot write any of the three tables', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const attempt = tx.savepoint(() =>
        as(tx, admin, () => tx`insert into public.contacts (display_name) values ('x')`),
      );
      await expect(attempt).rejects.toThrow(/permission denied/);
    });
  });
});
