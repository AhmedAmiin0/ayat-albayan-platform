import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-inbox-plan (migration 20261224000140): each inbox write emits its domain event in
// the same transaction, a lost race writes and emits nothing, and the auto-assign claim is
// idempotent by its dedup id. Rolled back; database only, nothing is sent.

const PHONE = '+966500007901';

const eventsOf = async (tx: Tx, kind: string, id: string) =>
  tx<{ id: string; payload: { assignee_id?: string; status?: string } }[]>`
    select id, payload from public.domain_events
    where kind = ${kind} and payload ->> 'conversation_id' = ${id}`;

test.describe('crm inbox writes (20261224000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a claim emits conversation.assigned once; the losing claim emits nothing', async () => {
    await rolledBack(async (tx) => {
      const a = await staffUser(tx, { tag: 'inbox-writes-a', role: 'sales' });
      const b = await staffUser(tx, { tag: 'inbox-writes-b', role: 'sales' });
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      const [first] = await tx<{ ok: boolean }[]>`select public.crm_inbox_take(${id}, ${a}) ok`;
      const [second] = await tx<{ ok: boolean }[]>`select public.crm_inbox_take(${id}, ${b}) ok`;
      expect([first?.ok, second?.ok]).toEqual([true, false]);
      const events = await eventsOf(tx, 'conversation.assigned', id);
      expect(events.map((e) => e.payload.assignee_id)).toEqual([a]);
    });
  });

  test('a status change applies only from the status it was read in', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      const [stale] = await tx<{ ok: boolean }[]>`
        select public.crm_inbox_set_status(${id}, 'open', 'closed', null) ok`;
      const [won] = await tx<{ ok: boolean }[]>`
        select public.crm_inbox_set_status(${id}, 'pending', 'closed', null) ok`;
      expect([stale?.ok, won?.ok]).toEqual([false, true]);
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
      const events = await eventsOf(tx, 'conversation.status_changed', id);
      expect(events.map((e) => e.payload.status)).toEqual(['closed']);
    });
  });

  test('a note is stored and its event carries the note id as the event id', async () => {
    await rolledBack(async (tx) => {
      const a = await staffUser(tx, { tag: 'inbox-writes-note', role: 'sales' });
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      const [note] = await tx<{ id: string }[]>`
        select id from public.crm_inbox_add_note(${id}, ${a}, 'تذكير', '{}')`;
      const events = await eventsOf(tx, 'conversation.note_added', id);
      expect(events.map((e) => e.id)).toEqual([note?.id]);
    });
  });

  test('auto-assign claims a chat once, however often it runs', async () => {
    await rolledBack(async (tx) => {
      const a = await staffUser(tx, { tag: 'inbox-writes-turn', role: 'sales' });
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      const pairs = tx.json([{ conversation_id: id, profile_id: a }]);
      const first = await tx`select public.crm_inbox_claim_many(${pairs})`;
      const again = await tx`select public.crm_inbox_claim_many(${pairs})`;
      expect([first.length, again.length]).toEqual([1, 0]);
      expect((await conversationOf(tx, PHONE)).assignee_id).toBe(a);
      expect(await eventsOf(tx, 'conversation.assigned', id)).toHaveLength(1);
    });
  });
});
