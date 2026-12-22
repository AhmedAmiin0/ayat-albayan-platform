import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { contactIdOf, guardian } from '../../support/messaging/crm-contacts/rows';

// docs/77-crm-contacts-plan «Owner» (migration 20261229000160): a claim (p_only_unassigned)
// takes a contact only when none of its chats has another owner, so a family with two numbers
// is never split between two people. Assigning with inbox.assign moves every chat. Rolled back.

const MAIN = '+966500007911';
const SECOND = '+966500007912';

const twoNumberFamily = async (tx: Tx): Promise<string> => {
  const g = await guardian(tx, { phone: MAIN, name: 'أسرة برقمين' });
  await tx`insert into public.guardian_phones (phone_e164, guardian_id) values (${SECOND}, ${g})`;
  const contact = await contactIdOf(tx, MAIN);
  expect(await contactIdOf(tx, SECOND)).toBe(contact);
  return contact;
};

const ownerOf = async (tx: Tx, phone: string): Promise<string | null> => {
  const [c] = await tx<{ a: string | null }[]>`select assignee_id as a from public.conversations
    where channel = 'whatsapp' and external_id = ${phone}`;
  return c?.a ?? null;
};

const assign = async (
  tx: Tx,
  input: { contact: string; to: string; by: string; claim: boolean },
): Promise<string[]> => {
  const rows = await tx<{ id: string }[]>`select x as id from public.crm_contacts_assign(
    ${[input.contact]}::uuid[], ${input.to}::uuid, ${input.by}::uuid, ${input.claim}) x`;
  return rows.map((r) => r.id);
};

test.describe('crm contacts assign (20261229000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a claim skips a two-number family when a colleague owns one of its chats', async () => {
    await rolledBack(async (tx) => {
      const me = await staffUser(tx, { tag: 'crm-contacts-claim-me', role: 'sales' });
      const colleague = await staffUser(tx, { tag: 'crm-contacts-claim-other', role: 'sales' });
      const contact = await twoNumberFamily(tx);
      await tx`update public.conversations set assignee_id = ${colleague}
        where channel = 'whatsapp' and external_id = ${MAIN}`;
      expect(await assign(tx, { contact, to: me, by: me, claim: true })).toEqual([]);
      expect([await ownerOf(tx, MAIN), await ownerOf(tx, SECOND)]).toEqual([colleague, null]);
    });
  });

  test('a claim takes the free chats when the only owner is me', async () => {
    await rolledBack(async (tx) => {
      const me = await staffUser(tx, { tag: 'crm-contacts-claim-mine', role: 'sales' });
      const contact = await twoNumberFamily(tx);
      await tx`update public.conversations set assignee_id = ${me}
        where channel = 'whatsapp' and external_id = ${MAIN}`;
      expect(await assign(tx, { contact, to: me, by: me, claim: true })).toEqual([contact]);
      expect([await ownerOf(tx, MAIN), await ownerOf(tx, SECOND)]).toEqual([me, me]);
    });
  });

  test('assigning (not a claim) moves every chat of the family', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const me = await staffUser(tx, { tag: 'crm-contacts-assign-me', role: 'sales' });
      const colleague = await staffUser(tx, { tag: 'crm-contacts-assign-other', role: 'sales' });
      const contact = await twoNumberFamily(tx);
      await tx`update public.conversations set assignee_id = ${colleague}
        where channel = 'whatsapp' and external_id = ${MAIN}`;
      expect(await assign(tx, { contact, to: me, by: admin, claim: false })).toEqual([
        contact,
        contact,
      ]);
      expect([await ownerOf(tx, MAIN), await ownerOf(tx, SECOND)]).toEqual([me, me]);
    });
  });
});
