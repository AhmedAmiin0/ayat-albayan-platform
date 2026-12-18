import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { conversationOf, message, reaction } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-inbox-plan (migration 20261224000110): a family message moves the chat to pending
// from any status; a person's reply (created_by set) moves pending to open, an automated send does
// not; a message older than a day moves nothing; one of two claims wins; the wake job reopens
// only due snoozes. Rolled back; database only, nothing is sent.

const PHONE = '+966500007801';
const SECOND = '+966500007802';

test.describe('crm inbox status (20261224000110)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a new chat is pending after the family writes, open after a staff reply', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('pending');
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      expect((await conversationOf(tx, PHONE)).status).toBe('open');
    });
  });

  test('an automated send (no created_by) leaves a pending chat pending', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('pending');
    });
  });

  test('a backdated message (history sync, import) changes nothing', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      await tx`update public.conversations set status = 'closed', closed_at = now() where id = ${id}`;
      await message(tx, { phone: PHONE, direction: 'inbound', ago: 2 * 24 * 60 });
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
      await tx`update public.conversations set status = 'pending', closed_at = null where id = ${id}`;
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'outbound', ago: 2 * 24 * 60, by });
      expect((await conversationOf(tx, PHONE)).status).toBe('pending');
    });
  });

  test('an inbound message reopens a closed chat and a snoozed one, clearing both marks', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      await tx`update public.conversations set status = 'closed', closed_at = now() where id = ${id}`;
      await message(tx, { phone: PHONE, direction: 'inbound' });
      expect(await conversationOf(tx, PHONE)).toMatchObject({ status: 'pending', closed_at: null });
      await tx`update public.conversations set status = 'snoozed',
        snoozed_until = now() + interval '1 day' where id = ${id}`;
      await message(tx, { phone: PHONE, direction: 'inbound' });
      expect(await conversationOf(tx, PHONE)).toMatchObject({
        status: 'pending',
        snoozed_until: null,
      });
    });
  });

  test('an automated outbound leaves closed and snoozed chats as they are', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      await tx`update public.conversations set status = 'closed', closed_at = now() where id = ${id}`;
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
      await tx`update public.conversations set status = 'snoozed', closed_at = null,
        snoozed_until = now() + interval '1 day' where id = ${id}`;
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('snoozed');
    });
  });

  test('a reaction moves nothing', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      await reaction(tx, PHONE);
      expect((await conversationOf(tx, PHONE)).status).toBe('open');
    });
  });

  test('of two claims only the first wins, and the chat keeps its first owner', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      const { id } = await conversationOf(tx, PHONE);
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'crm-inbox-claim', role: 'sales' });
      const claim = async (who: string) =>
        (await tx<{ won: boolean }[]>`select public.crm_inbox_claim(${id}, ${who}) as won`)[0]?.won;
      expect(await claim(sales)).toBe(true);
      expect(await claim(admin)).toBe(false);
      const row = await conversationOf(tx, PHONE);
      expect(row.assignee_id).toBe(sales);
      expect(row.assigned_at).not.toBeNull();
    });
  });

  test('the wake reopens only the snoozes that are due', async () => {
    await rolledBack(async (tx) => {
      await message(tx, { phone: PHONE, direction: 'inbound' });
      await message(tx, { phone: SECOND, direction: 'inbound' });
      const due = (await conversationOf(tx, PHONE)).id;
      const later = (await conversationOf(tx, SECOND)).id;
      await tx`update public.conversations set status = 'snoozed',
        snoozed_until = now() - interval '1 minute' where id = ${due}`;
      await tx`update public.conversations set status = 'snoozed',
        snoozed_until = now() + interval '1 hour' where id = ${later}`;
      const woken = await tx<{ id: string }[]>`select w as id from public.crm_inbox_wake(now()) w`;
      expect(woken.map((w) => w.id)).toContain(due);
      expect(woken.map((w) => w.id)).not.toContain(later);
      expect(await conversationOf(tx, PHONE)).toMatchObject({
        status: 'open',
        snoozed_until: null,
      });
      expect((await conversationOf(tx, SECOND)).status).toBe('snoozed');
    });
  });
});
