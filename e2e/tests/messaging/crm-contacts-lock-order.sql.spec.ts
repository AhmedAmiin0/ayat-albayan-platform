import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import { chatOf, dropChat, gate, secondSession } from '../../support/messaging/crm-contacts/race';
import { conversationOf, message } from '../../support/messaging/crm-inbox/rows';

// One lock order for a chat (migration 20261229000140): the per-phone advisory lock first, then
// the conversations row. A booking holds the phone's lock (it inserted the guardian) and then
// writes its automated confirmation while the family's inbound message arrives: both commit, no
// 40P01. Two real sessions (committed rows, deleted at the end); database only, nothing sent.

const PHONE = '+966500007961';

test.describe('crm contacts lock order (20261229000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a holder of the phone lock and an inbound message on one chat both commit', async () => {
    await withSql(async (sql) => {
      await dropChat(sql, PHONE);
      await chatOf(sql, PHONE);
      try {
        const held = gate();
        const go = gate();
        const first = sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(850, hashtext(${PHONE}))`;
          held.open();
          await go.wait;
          await message(tx, { phone: PHONE, direction: 'outbound' });
        });
        await held.wait;
        const second = secondSession((tx) => message(tx, { phone: PHONE, direction: 'inbound' }));
        await second.blocked();
        go.open();
        const settled = await Promise.allSettled([first, second.run]);
        expect(settled.map((s) => s.status)).toEqual(['fulfilled', 'fulfilled']);
        await sql.begin(async (tx) => {
          expect((await conversationOf(tx, PHONE)).status).toBe('pending');
        });
      } finally {
        await dropChat(sql, PHONE);
      }
    });
  });
});
