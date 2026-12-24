import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactIdOf, lead, rowCount } from '../../support/messaging/crm-contacts/rows';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Nothing is sent» (migrations 20261229000130, 160): a contact typed
// in makes no lead, student or family and no message. When the person writes later and today's
// inbound path makes the lead, the lead joins that same contact. Its handles are written in the
// same transaction, so a handle taken meanwhile leaves no contact. Rolled back; nothing is sent.

const PHONE = '+966500007986';
const SECOND = '+966500007913';
const HANDLES = JSON.stringify([{ channel: 'instagram', handle: 'e2e.contacts.create.7913' }]);
const RECORDS = ['leads', 'guardians', 'students', 'messages', 'push_notifications'] as const;

const records = async (tx: Tx) => Promise.all(RECORDS.map(async (t) => rowCount(tx, t)));

const create = async (tx: Tx, input: { name: string; phone: string | null; by: string }) => {
  const [c] = await tx<{ id: string }[]>`select public.crm_contacts_create(${input.name}::text,
    ${input.phone}::text, ${input.by}::uuid, null) as id`;
  if (!c) throw new Error('contact not written');
  return c.id;
};

test.describe('crm contacts create (20261229000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a typed contact makes no record and no message, only a closed chat row', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const before = await records(tx);
      const id = await create(tx, { name: 'جهة يدوية', phone: PHONE, by });
      const bare = await create(tx, { name: 'جهة بلا رقم', phone: null, by });
      expect(await records(tx)).toEqual(before);
      expect(await contactIdOf(tx, PHONE)).toBe(id);
      expect(await conversationOf(tx, PHONE)).toMatchObject({
        status: 'closed',
        assignee_id: null,
      });
      const [k] = await tx<{ links: boolean; created_by: string; name: string }[]>`select
          coalesce(lead_id, guardian_id, teacher_id) is not null as links, created_by,
          display_name as name
        from public.contacts where id = ${id}`;
      expect(k).toEqual({ links: false, created_by: by, name: 'جهة يدوية' });
      const [chats] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.conversations where contact_id = ${bare}`;
      expect(chats?.n).toBe(0);
    });
  });

  test('a later inbound message and the lead the webhook makes join the same contact', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const id = await create(tx, { name: 'جهة يدوية', phone: PHONE, by });
      await message(tx, { phone: PHONE, direction: 'inbound' });
      expect(await contactIdOf(tx, PHONE)).toBe(id);
      expect((await conversationOf(tx, PHONE)).status).toBe('pending');
      const leadId = await lead(tx, { phone: PHONE, name: 'عميل من الرسالة' });
      expect(await contactIdOf(tx, PHONE)).toBe(id);
      const [k] = await tx<{ lead_id: string; name: string }[]>`select lead_id,
        display_name as name from public.contacts where id = ${id}`;
      expect(k).toEqual({ lead_id: leadId, name: 'عميل من الرسالة' });
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.contacts c
        join public.contact_identities i on i.contact_id = c.id
        where i.channel = 'whatsapp' and i.external_id = ${PHONE}`;
      expect(n?.n).toBe(1);
    });
  });

  test('handles are written with the contact; a handle taken meanwhile writes nothing', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      // Sent as text, then cast: a parameter typed jsonb would be encoded a second time.
      const [c] = await tx<{ id: string }[]>`select public.crm_contacts_create('جهة بحساب',
        null, ${by}::uuid, null, ${HANDLES}::text::jsonb) as id`;
      const held = await tx<{ contact_id: string }[]>`select contact_id
        from public.contact_handles where handle = 'e2e.contacts.create.7913'`;
      expect(held).toEqual([{ contact_id: c?.id }]);
      const before = await rowCount(tx, 'contacts');
      const again = tx.savepoint(
        () => tx`select public.crm_contacts_create('جهة ثانية', ${SECOND}::text, ${by}::uuid,
          null, ${HANDLES}::text::jsonb)`,
      );
      await expect(again).rejects.toThrow(/contact_handles_channel_handle_key/);
      expect(await rowCount(tx, 'contacts')).toBe(before);
      const [ids] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_identities where external_id = ${SECOND}`;
      expect(ids?.n).toBe(0);
    });
  });
});
