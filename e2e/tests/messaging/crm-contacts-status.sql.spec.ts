import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { lead } from '../../support/messaging/crm-contacts/rows';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Chats with no messages» (migration 20261229000140): a chat row made
// without a message starts closed. The first staff message on it opens it; a chat a person closed
// on purpose stays closed on a staff reply; an automated send moves nothing; the family's message
// reopens it as pending. Rolled back; database only, nothing is sent.

const PHONE = '+966500007951';

test.describe('crm contacts first staff reply (20261229000140)', () => {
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

  test('an automated message on a message-less chat leaves it closed', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: PHONE });
      await message(tx, { phone: PHONE, direction: 'outbound' });
      expect((await conversationOf(tx, PHONE)).status).toBe('closed');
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
