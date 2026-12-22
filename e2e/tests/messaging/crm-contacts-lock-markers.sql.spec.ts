import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import type { Tx } from '../../support/core/rls';
import { chatOf, dropChat, gate, secondSession } from '../../support/messaging/crm-contacts/race';

// A hidden row takes no phone lock in crm_inbox_status_follow (migration 20261229000140):
// mark-as-read locks the family's message and then the phone, while the family's delete marker
// updates that message in messages_markers_on_insert. Both commit and the marker is applied.
// Two real sessions (committed rows, deleted at the end); database only, nothing sent.

const PHONE = '+966500007962';
const TARGET = 'wamid.e2e-lock-markers-target';

async function inbound(tx: Tx): Promise<void> {
  await tx`insert into public.messages
      (direction, phone_e164, body, line, status, wa_message_id)
    values ('inbound', ${PHONE}, 'x', 'chat', 'delivered', ${TARGET})`;
}

async function deleteMarker(tx: Tx): Promise<void> {
  await tx`insert into public.messages
      (direction, phone_e164, line, status, wa_message_id, interactive_payload)
    values ('inbound', ${PHONE}, 'chat', 'delivered', 'wamid.e2e-lock-markers-revoke',
      ${tx.json({ type: 'revoke', marker: true, target: TARGET })})`;
}

async function markRead(tx: Tx): Promise<void> {
  await tx`update public.messages set read_at = now()
    where phone_e164 = ${PHONE} and direction = 'inbound' and read_at is null`;
}

test.describe('crm contacts lock order for hidden rows (20261229000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("mark-as-read and the family's delete marker for that message both commit", async () => {
    await withSql(async (sql) => {
      await dropChat(sql, PHONE);
      await chatOf(sql, PHONE);
      try {
        await sql.begin((tx) => inbound(tx));
        const marked = gate();
        const go = gate();
        const first = sql.begin(async (tx) => {
          await markRead(tx);
          marked.open();
          await go.wait;
        });
        await marked.wait;
        const second = secondSession((tx) => deleteMarker(tx));
        await second.blocked();
        go.open();
        const settled = await Promise.allSettled([first, second.run]);
        expect(settled.map((s) => s.status)).toEqual(['fulfilled', 'fulfilled']);
        const [t] = await sql<{ deleted: boolean; read: boolean }[]>`select
            deleted_at is not null as deleted, read_at is not null as read
          from public.messages where wa_message_id = ${TARGET}`;
        expect(t).toEqual({ deleted: true, read: true });
      } finally {
        await dropChat(sql, PHONE);
      }
    });
  });
});
