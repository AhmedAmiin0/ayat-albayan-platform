import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { identityGaps } from '../../support/messaging/crm-contacts/merge';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { conversationOf } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Everyone has a contact» (migration 20261229000130): a lead or a family
// number with no message gets a contact, an identity and a closed, unassigned chat row, from the
// record trigger or the backfill; a failure there never aborts the record write; the backfill adds
// nothing to the team strip or the queue. Rolled back; database only, nothing is sent.

const LEAD_PHONE = '+966500007943';
const MAIN = '+966500007944';
const SECOND = '+966500007945';
const BROKEN = '+966500007946';

interface Linked {
  lead: boolean;
  guardian: boolean;
}

const linksOf = async (tx: Tx, contact: string): Promise<Linked | undefined> => {
  const [k] = await tx<Linked[]>`select lead_id is not null as lead,
    guardian_id is not null as guardian from public.contacts where id = ${contact}`;
  return k;
};

/** Takes the phones back to before phase 3: no contact, identity or chat row. */
async function forget(tx: Tx, phones: readonly string[]): Promise<void> {
  const ids = await tx<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = any (${[...phones]}::text[])`;
  await tx`delete from public.conversations
    where channel = 'whatsapp' and external_id = any (${[...phones]}::text[])`;
  await tx`delete from public.contacts where id = any (${ids.map((i) => i.id)}::uuid[])`;
}

/** The migration's own loop: batches until none is left. */
const backfillAll = async (tx: Tx) =>
  tx.unsafe(`do $$ begin
    loop exit when public.crm_contacts_backfill(1000) = 0; end loop;
  end $$`);

interface Team {
  profile_id: string;
  open_count: number;
}

const teamAndQueue = async (tx: Tx) => {
  const team = await tx<Team[]>`select profile_id, open_count from public.crm_inbox_team()`;
  const [q] = await tx<{ unassigned: number }[]>`select unassigned from public.crm_inbox_queue()`;
  return { team, unassigned: q?.unassigned };
};

test.describe('crm contacts backfill and record triggers (20261229000130)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a new lead with no message gets a contact, an identity and a closed chat', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD_PHONE });
      const contact = await contactIdOf(tx, LEAD_PHONE);
      expect(await linksOf(tx, contact)).toEqual({ lead: true, guardian: false });
      expect(await conversationOf(tx, LEAD_PHONE)).toMatchObject({
        status: 'closed',
        assignee_id: null,
      });
      const [m] = await tx<{ n: number }[]>`select count(*)::int as n from public.messages
        where phone_e164 = ${LEAD_PHONE}`;
      expect(m?.n).toBe(0);
    });
  });

  test("a family's main and second numbers each get an identity on the family's contact", async () => {
    await rolledBack(async (tx) => {
      const g = await guardian(tx, { phone: MAIN, name: 'ولي أمر الرقمين' });
      await tx`insert into public.guardian_phones (phone_e164, guardian_id) values (${SECOND}, ${g})`;
      const family = await contactIdOf(tx, MAIN);
      expect(await contactIdOf(tx, SECOND)).toBe(family);
      expect(await linksOf(tx, family)).toEqual({ lead: false, guardian: true });
      expect((await conversationOf(tx, SECOND)).status).toBe('closed');
    });
  });

  test('a lead whose contact cannot be made is still written, with a warning only', async () => {
    await rolledBack(async (tx) => {
      const gaps = await identityGaps(tx);
      // contacts.display_name holds at most 200 characters; leads.name has no limit.
      await lead(tx, { phone: BROKEN, name: 'ع'.repeat(201) });
      expect(await identityGaps(tx)).toBe(gaps + 1);
      const [l] = await tx<{ n: number }[]>`select count(*)::int as n from public.leads
        where phone_e164 = ${BROKEN}`;
      expect(l?.n).toBe(1);
      const [i] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_identities where channel = 'whatsapp' and external_id = ${BROKEN}`;
      expect(i?.n).toBe(0);
      const [p] = await tx<{ src: string }[]>`select prosrc as src from pg_proc
        where proname = 'crm_contacts_record_follow'
          and pronamespace = 'public'::regnamespace`;
      expect(p?.src).toMatch(/exception when others then\s+raise warning/);
    });
  });

  test('the backfill fills old numbers and leaves the team strip and the queue as they were', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD_PHONE });
      const g = await guardian(tx, { phone: MAIN, name: 'ولي أمر الرقمين' });
      await tx`insert into public.guardian_phones (phone_e164, guardian_id) values (${SECOND}, ${g})`;
      await forget(tx, [LEAD_PHONE, MAIN, SECOND]);
      const before = await teamAndQueue(tx);
      await backfillAll(tx);
      expect(await teamAndQueue(tx)).toEqual(before);
      expect(await linksOf(tx, await contactIdOf(tx, LEAD_PHONE))).toEqual({
        lead: true,
        guardian: false,
      });
      const family = await contactIdOf(tx, MAIN);
      expect(await contactIdOf(tx, SECOND)).toBe(family);
      const chats = await Promise.all(
        [LEAD_PHONE, MAIN, SECOND].map(async (p) => conversationOf(tx, p)),
      );
      expect(chats.map((c) => [c.status, c.assignee_id])).toEqual([
        ['closed', null],
        ['closed', null],
        ['closed', null],
      ]);
      const [again] = await tx<{ n: number }[]>`select public.crm_contacts_backfill(1000) as n`;
      expect(again?.n).toBe(0);
    });
  });
});
