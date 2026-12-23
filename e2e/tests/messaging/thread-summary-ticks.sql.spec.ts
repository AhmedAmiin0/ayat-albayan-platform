import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';

// Migration 20261229000620: an update recomputes the summary only (no conversation pass), and a
// status alone only for the summary's last message. After every kind of write the phone's summary,
// conversation and contact equal what a full thread_summary_refresh makes of them. Real database,
// rolled back.

const A = '+966500001251';
const B = '+966500001252';

/** The phone's summary (no updated_at), its conversation and the contact behind it. */
async function snapshot(tx: Tx, phone: string): Promise<unknown> {
  const [row] = await tx<{ snap: unknown }[]>`select jsonb_build_object(
      'summary', (select to_jsonb(s) - 'updated_at' from public.thread_summaries s
        where s.phone_e164 = ${phone}),
      'conversation', (select jsonb_build_object('id', c.id, 'contact', c.contact_id)
        from public.conversations c where c.channel = 'whatsapp' and c.external_id = ${phone}),
      'contact', (select jsonb_build_object('id', k.id, 'name', k.display_name,
          'lead', k.lead_id, 'guardian', k.guardian_id, 'teacher', k.teacher_id)
        from public.contact_identities i join public.contacts k on k.id = i.contact_id
        where i.channel = 'whatsapp' and i.external_id = ${phone})) as snap`;
  return row?.snap;
}

/** The write's result equals a full refresh of the same phone. */
async function same(tx: Tx, phone: string, label: string): Promise<void> {
  const after = await snapshot(tx, phone);
  await tx`select public.thread_summary_refresh(${phone})`;
  expect(after, label).toEqual(await snapshot(tx, phone));
}

const insert = async (tx: Tx, row: { phone: string; dir: string; mins: number }) => {
  const [m] = await tx<{ id: string }[]>`insert into public.messages
    (direction, phone_e164, body, created_at)
    values (${row.dir}::public.message_direction, ${row.phone}, 'e2e summary',
      now() - make_interval(mins => ${row.mins})) returning id`;
  if (!m) throw new Error('no message');
  return m.id;
};

test.describe('thread summary on ticks (20261229000620)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('every kind of write leaves the summary and the conversation a full refresh makes', async () => {
    await rolledBack(async (tx) => {
      const inbound = await insert(tx, { phone: A, dir: 'inbound', mins: 30 });
      await same(tx, A, 'insert inbound');
      const older = await insert(tx, { phone: A, dir: 'outbound', mins: 20 });
      const last = await insert(tx, { phone: A, dir: 'outbound', mins: 10 });
      await same(tx, A, 'insert outbound');
      await tx`update public.messages set error_code = 'sending', attempts = 1 where id = ${last}`;
      await same(tx, A, 'claim of the last row');
      await tx`update public.messages set status = 'sent', error_code = null, sent_at = now()
        where id = ${last}`;
      await same(tx, A, 'sent tick of the last row');
      await tx`update public.messages set status = 'delivered', delivered_at = now()
        where id in (${older}, ${last})`;
      await same(tx, A, 'delivered ticks, one of an older row');
      await tx`update public.messages set status = 'failed', error_code = 'x' where id = ${older}`;
      await same(tx, A, 'an older row failed');
      await tx`update public.messages set status = 'read', read_at = now() where id = ${last}`;
      await same(tx, A, 'family read');
      await tx`update public.messages set read_at = now() where id = ${inbound}`;
      await same(tx, A, 'staff read mark');
      await tx`update public.messages set body = 'e2e edited' where id = ${last}`;
      await same(tx, A, 'edit of the last row');
      await tx`insert into public.leads (phone_e164, name) values (${A}, 'e2e lead')`;
      await tx`update public.messages set status = 'delivered' where id = ${older}`;
      await same(tx, A, 'a tick after the phone became a lead');
      await tx`delete from public.messages where id = ${last}`;
      await same(tx, A, 'delete of the last row');
      await tx`update public.messages set status = 'read', read_at = now() where id = ${older}`;
      await same(tx, A, 'a tick of the new last row');
      await tx`update public.messages set phone_e164 = ${B} where id = ${older}`;
      await same(tx, A, 'a row moved away');
      await same(tx, B, 'a row moved here');
    });
  });

  test('a phone left with no message loses its summary and keeps its conversation as it was', async () => {
    await rolledBack(async (tx) => {
      await insert(tx, { phone: A, dir: 'inbound', mins: 5 });
      const before = (await snapshot(tx, A)) as { conversation: unknown; contact: unknown };
      await tx`delete from public.messages where phone_e164 = ${A}`;
      const after = (await snapshot(tx, A)) as { summary: unknown; conversation: unknown };
      expect(after.summary).toBeNull();
      expect(after.conversation).toEqual(before.conversation);
      await same(tx, A, 'every message deleted');
    });
  });
});
