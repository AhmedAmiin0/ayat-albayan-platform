import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { SEED, conversationOf, message, toDefaults } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-inbox-plan (migration 20261224000120): the first switch-on state fills only rows
// still at their defaults: the lead's owner as assignee; pending when the family wrote last within
// 7 days, open when anyone wrote within 7 days, else closed at the last message (an old chat where
// the family wrote last too). Running it twice changes nothing.

const WAITING = '+966500007811';
const RECENT = '+966500007812';
const OLD = '+966500007813';
const MOVED = '+966500007814';
const OWNED = '+966500007815';
const OLD_WAITING = '+966500007816';
const PHONES = [WAITING, RECENT, OLD, MOVED, OWNED, OLD_WAITING];
const DAY = 24 * 60;

async function chats(tx: Tx, owner: string): Promise<void> {
  await tx`insert into public.leads (phone_e164, name, assigned_to)
    values (${WAITING}, 'عميل ينتظر', ${owner})`;
  await message(tx, { phone: WAITING, direction: 'outbound', ago: 10 });
  await message(tx, { phone: WAITING, direction: 'inbound', ago: 5 });
  await message(tx, { phone: RECENT, direction: 'inbound', ago: 2 * DAY + 5 });
  await message(tx, { phone: RECENT, direction: 'outbound', ago: 2 * DAY });
  await message(tx, { phone: OLD, direction: 'inbound', ago: 30 * DAY + 5 });
  await message(tx, { phone: OLD, direction: 'outbound', ago: 30 * DAY });
  await message(tx, { phone: MOVED, direction: 'inbound', ago: 5 });
  await tx`insert into public.leads (phone_e164, name, assigned_to)
    values (${OWNED}, 'عميل مسند', ${owner})`;
  await message(tx, { phone: OWNED, direction: 'inbound', ago: 5 });
  await message(tx, { phone: OLD_WAITING, direction: 'outbound', ago: 30 * DAY });
  await message(tx, { phone: OLD_WAITING, direction: 'inbound', ago: 8 * DAY });
}

const snapshot = async (tx: Tx) => Promise.all(PHONES.map(async (p) => conversationOf(tx, p)));

test.describe('crm inbox seed (20261224000120)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('fills owners and statuses of default rows only, and a second run changes nothing', async () => {
    await rolledBack(async (tx) => {
      const owner = await staffUser(tx, { tag: 'crm-inbox-seed', role: 'sales' });
      const admin = await userId(tx, USERS.admin.email);
      await chats(tx, owner);
      await toDefaults(tx, PHONES);
      const moved = (await conversationOf(tx, MOVED)).id;
      await tx`update public.conversations set status = 'snoozed',
        snoozed_until = now() + interval '1 day' where id = ${moved}`;
      const owned = (await conversationOf(tx, OWNED)).id;
      await tx`update public.conversations set assignee_id = ${admin},
        assigned_at = now() - interval '1 day' where id = ${owned}`;

      await tx.unsafe(SEED);

      expect(await conversationOf(tx, WAITING)).toMatchObject({
        status: 'pending',
        assignee_id: owner,
      });
      expect((await conversationOf(tx, WAITING)).assigned_at).not.toBeNull();
      expect(await conversationOf(tx, RECENT)).toMatchObject({ status: 'open', assignee_id: null });
      const old = await conversationOf(tx, OLD);
      expect(old.status).toBe('closed');
      const [last] = await tx<{ at: string }[]>`select last_message_at::text as at
        from public.thread_summaries where phone_e164 = ${OLD}`;
      expect(old.closed_at).toBe(last?.at);
      expect((await conversationOf(tx, OLD_WAITING)).status).toBe('closed');
      expect((await conversationOf(tx, MOVED)).status).toBe('snoozed');
      expect((await conversationOf(tx, OWNED)).assignee_id).toBe(admin);

      const once = await snapshot(tx);
      await tx.unsafe(SEED);
      expect(await snapshot(tx)).toEqual(once);
    });
  });

  test('a lead owner who is disabled is not made the assignee', async () => {
    await rolledBack(async (tx) => {
      const owner = await staffUser(tx, { tag: 'crm-inbox-seed-off', role: 'sales' });
      await chats(tx, owner);
      await tx`update public.profiles set disabled_at = now() where id = ${owner}`;
      await toDefaults(tx, [WAITING]);
      await tx.unsafe(SEED);
      expect((await conversationOf(tx, WAITING)).assignee_id).toBeNull();
    });
  });
});
