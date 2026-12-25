import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { lead } from '../../support/messaging/crm-contacts/rows';
import { pipelineOn } from '../../support/sales/crm-pipeline/rows';

// docs/77-crm-pipeline-plan «Events» (migration 20261230000110): lead.status_changed from one
// trigger, only while crm_pipeline_enabled is on; from null on insert; at most one event per real
// change; a failing broadcast keeps the outbox row; a failing outbox or switch reader stops neither
// the lead write nor an inbound message. CI's stack has no Realtime, so crm_pipeline_send is
// replaced inside the rolled-back transaction. Rolled back; database only.

const A = '+966500006301';

async function eventsOf(tx: Tx, lead: string) {
  return tx<{ payload: Record<string, string | null> }[]>`select payload from public.domain_events
    where kind = 'lead.status_changed' and payload ->> 'lead_id' = ${lead}
    order by occurred_at, payload ->> 'from' nulls first`;
}

const RAISE = (fn: string, args: string) => `create or replace function public.${fn}(${args})
  returns void language plpgsql set search_path = '' as $$ begin raise exception 'down'; end $$;`;

/** A new lead, its next status and an inbound message are all saved, and no event is told. */
async function expectSavedWithoutEvent(tx: Tx) {
  const id = await lead(tx, { phone: A });
  await tx`update public.leads set status = 'contacted' where id = ${id}`;
  await tx`insert into public.messages (direction, phone_e164, body, line, status)
    values ('inbound', ${A}, 'still saved', 'chat', 'delivered')`;
  const [l] = await tx<{ s: string }[]>`select status::text s from public.leads where id = ${id}`;
  expect(l?.s).toBe('contacted');
  const [m] = await tx<{ n: number }[]>`select count(*)::int n from public.messages
    where phone_e164 = ${A}`;
  expect(m?.n).toBe(1);
  expect(await eventsOf(tx, id)).toEqual([]);
}

test.describe('lead.status_changed (20261230000110)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('nothing while the switch is off', async () => {
    await rolledBack(async (tx) => {
      await pipelineOn(tx, false);
      const id = await lead(tx, { phone: A });
      await tx`update public.leads set status = 'contacted' where id = ${id}`;
      expect(await eventsOf(tx, id)).toEqual([]);
    });
  });

  test('one event per real change while on, from null on insert', async () => {
    await rolledBack(async (tx) => {
      await pipelineOn(tx, true);
      const id = await lead(tx, { phone: A });
      await tx`update public.leads set status = 'contacted' where id = ${id}`;
      await tx`update public.leads set status = 'contacted' where id = ${id}`;
      await tx`update public.leads set name = 'اسم آخر' where id = ${id}`;
      expect((await eventsOf(tx, id)).map((e) => e.payload)).toEqual([
        { lead_id: id, from: null, to: 'new' },
        { lead_id: id, from: 'new', to: 'contacted' },
      ]);
    });
  });

  test('a failing broadcast keeps the outbox row and the write', async () => {
    await rolledBack(async (tx) => {
      await pipelineOn(tx, true);
      await tx.unsafe(RAISE('crm_pipeline_send', 'p_kind text, p_payload jsonb'));
      const id = await lead(tx, { phone: A });
      await tx`update public.leads set status = 'lost' where id = ${id}`;
      expect(await eventsOf(tx, id)).toHaveLength(2);
    });
  });

  test('a failing outbox sends no event and stops neither the lead nor a message', async () => {
    await rolledBack(async (tx) => {
      await pipelineOn(tx, true);
      await tx.unsafe(`create or replace function public.enqueue_domain_event(
        p_kind text, p_payload jsonb, p_id uuid default gen_random_uuid()) returns uuid
        language plpgsql security definer set search_path = '' as $$
        begin raise exception 'outbox down'; end $$;`);
      await expectSavedWithoutEvent(tx);
    });
  });

  test('a broken switch reader stops neither the lead nor a message', async () => {
    await rolledBack(async (tx) => {
      await tx.unsafe(`create or replace function public.crm_pipeline_on() returns boolean
        language plpgsql stable security definer set search_path = '' as $$
        begin raise exception 'settings down'; end $$;`);
      await expectSavedWithoutEvent(tx);
    });
  });
});
