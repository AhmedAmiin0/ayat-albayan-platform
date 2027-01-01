import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { planOf } from '../../support/messaging/crm-contacts/load';

// Migration 20261229000610: the app-send expiry sweep (AppSendExpiryRepo.settled) reads through
// messages_app_send_open_idx, which holds only the rows still waiting for their echo, and no
// longer walks every app-sent row ever made. Rolled back; database only.

const SWEEP = `select id from public.messages
  where direction = 'outbound' and status = any (array['queued', 'failed']::public.message_status[])
    and wa_message_id is null and app_send_until is not null
    and app_send_until <= now() - interval '1 minute'
    and (error_code is null or error_code not in ('sending', 'app_send_unconfirmed'))
  order by app_send_until limit 100`;

test.describe('app-send expiry sweep (20261229000610)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('reads the open rows through their own index, the sent ones stay out of it', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.messages
        (direction, phone_e164, body, status, wa_message_id, app_send_until)
        select 'outbound', '+966500099002', 'e2e app send', 'sent', 'e2e-app-send-' || g,
          now() - make_interval(mins => g)
        from generate_series(1, 300) g`;
      await tx`insert into public.messages (direction, phone_e164, body, app_send_until)
        values ('outbound', '+966500099001', 'e2e open', now() - interval '20 minutes')`;
      await tx`analyze public.messages`;
      await tx`set local enable_seqscan = off`;
      const plan = await planOf(tx, { label: 'app-send sweep', query: SWEEP });
      expect(plan).toContain('messages_app_send_open_idx');
      const rows = await tx.unsafe(SWEEP);
      expect(rows).toHaveLength(1);
      const [size] = await tx<{ open: number }[]>`select count(*)::int as open from public.messages
        where app_send_until is not null and wa_message_id is null and direction = 'outbound'
          and status in ('queued', 'failed')`;
      expect(size?.open).toBe(1);
    });
  });
});
