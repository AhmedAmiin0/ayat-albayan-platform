import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { lead } from '../../support/messaging/crm-contacts/rows';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Chats with no messages» (migration 20261229000140): a chat row made
// without a message starts closed with no closed_at. Its first message opens it, whoever sends it
// and however old, as a brand-new chat is on develop; a fresh inbound one leaves it pending; a
// chat a person closed stays closed on a staff reply. Rolled back; database only, nothing sent.

const PHONE = '+966500007951';

const unassigned = async (tx: Tx): Promise<number> => {
  const [q] = await tx<{ n: number }[]>`select unassigned::int as n from public.crm_inbox_queue()`;
  return q?.n ?? 0;
};

test.describe('crm contacts first message (20261229000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the first staff message on a message-less closed chat opens it', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      expect(await conversationOf(tx, PHONE)).toMatchObject({ status: 'open', closed_at: null });
    });
  });

  test('a chat a person closed on purpose stays closed on a staff reply', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'inbound' });
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      const { id, status } = await conversationOf(tx, PHONE);
      expect(status).toBe('open');
      const [closed] = await tx<{ ok: boolean }[]>`
        select public.crm_inbox_set_status(${id}, 'open', 'closed', null) ok`;
      expect(closed?.ok).toBe(true);
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
    });
  });

  test('an automated send opens a message-less chat and a staff send keeps it open', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('open');
      const by = await userId(tx, USERS.admin.email);
      await message(tx, { phone: PHONE, direction: 'outbound', by });
      expect((await conversationOf(tx, PHONE)).status).toBe('open');
    });
  });

  test('a first inbound message two days old opens a message-less chat', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      await message(tx, { phone: PHONE, direction: 'inbound', ago: 2 * 24 * 60 });
      expect((await conversationOf(tx, PHONE)).status).toBe('open');
    });
  });

  test('a lead and an automated first message add one unassigned chat, as on develop', async () => {
    await rolledBack(async (tx) => {
      const before = await unassigned(tx);
      await lead(tx, { phone: PHONE });
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect(await unassigned(tx)).toBe(before + 1);
    });
  });

  test("the family's first message reopens a message-less chat as pending", async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      await message(tx, { phone: PHONE, direction: 'inbound' });
      expect(await conversationOf(tx, PHONE)).toMatchObject({
        status: 'pending',
        assignee_id: null,
        closed_at: null,
      });
    });
  });
});
