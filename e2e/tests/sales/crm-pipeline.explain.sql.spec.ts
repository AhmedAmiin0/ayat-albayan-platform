import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { planOf, runMs } from '../../support/messaging/crm-contacts/load';

// docs/77-crm-pipeline-plan Task 2: the board, one stage and the trial read with 5,000 leads,
// written straight into the tables inside the rolled-back transaction with the lead triggers off
// (each would take a phone lock held to the end): a number (+966500006nnnn), its contact,
// identity, chat and thread summary. The plans print in the CI log.

const LOAD = 5000;

async function loadLeads(tx: Tx): Promise<void> {
  await tx`alter table public.leads disable trigger user`;
  await tx`insert into public.leads (id, phone_e164, name, status, last_inbound_at)
    select md5('e2e-pipeline-load:' || g)::uuid, '+966500006' || lpad(g::text, 4, '0'),
      'e2e-pipeline-' || g, (array['new', 'contacted', 'no_reply', 'lost'])[1 + g % 4]::public.lead_status,
      now() - make_interval(mins => g)
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.contacts (id, display_name, lead_id)
    select md5('e2e-pipeline-contact:' || g)::uuid, 'e2e-pipeline-' || g,
      md5('e2e-pipeline-load:' || g)::uuid
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.contact_identities (contact_id, channel, external_id)
    select md5('e2e-pipeline-contact:' || g)::uuid, 'whatsapp', '+966500006' || lpad(g::text, 4, '0')
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.conversations (channel, external_id, contact_id, status)
    select 'whatsapp', '+966500006' || lpad(g::text, 4, '0'), md5('e2e-pipeline-contact:' || g)::uuid,
      'closed'
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.thread_summaries (phone_e164, last_message_id, last_direction,
      last_status, last_message_at)
    select '+966500006' || lpad(g::text, 4, '0'), gen_random_uuid(), 'inbound', 'delivered',
      now() - make_interval(secs => g)
    from generate_series(1, ${LOAD}::int) g
    on conflict (phone_e164) do nothing`;
  await tx`analyze public.leads, public.contacts, public.contact_identities, public.conversations,
    public.thread_summaries`;
  await tx`alter table public.leads enable trigger user`;
}

test.describe('crm pipeline plans with 5,000 leads', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the board, one stage and the trials answer within a second', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await loadLeads(tx);
      const board = `select * from public.crm_pipeline_cards('${admin}', 'all', null, null,
        null, null, 10, null)`;
      const stage = `select * from public.crm_pipeline_cards('${admin}', 'all', null, 'lost',
        null, null, 25, null)`;
      const ids = `(select array_agg(id) from (select id from public.leads limit 250) x)`;
      const trials = `select * from public.crm_pipeline_trials('${admin}', ${ids})`;
      expect(await runMs(tx, { label: 'pipeline board', query: board })).toBeLessThan(1000);
      expect(await runMs(tx, { label: 'pipeline stage', query: stage })).toBeLessThan(1000);
      expect(await runMs(tx, { label: 'pipeline trials', query: trials })).toBeLessThan(1000);
      const inner = await planOf(tx, {
        label: 'pipeline owner lookup',
        query: `select 1 from public.contact_identities i where i.channel = 'whatsapp'
          and i.external_id = '+9665000060001'`,
      });
      expect(inner).toMatch(/Index/);
      const chats = await planOf(tx, {
        label: 'pipeline chat owner',
        query: `select cv.assignee_id from public.conversations cv
          left join public.thread_summaries cs
            on cv.channel = 'whatsapp' and cs.phone_e164::text = cv.external_id
          where cv.contact_id = md5('e2e-pipeline-contact:1')::uuid
          order by cs.last_message_at desc nulls last limit 1`,
      });
      expect(chats).toMatch(/Index/);
    });
  });
});
