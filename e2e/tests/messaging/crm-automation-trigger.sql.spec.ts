import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactFor, liveAutomation, switchAutomations } from './crm-automation.helpers';

// Migrations 20270102000230-240: the message trigger never fails or blocks an inbound insert and
// skips markers, old rows and quiet copies; the job's counts and the claim's plan. Real database,
// rolled back.

const A = '+966500077301';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The message.received events of this phone's own messages, never another spec's. */
const received = (tx: Tx, phone: string) =>
  tx<{ id: string }[]>`select e.id::text from public.domain_events e
    join public.messages m on m.id = (e.payload ->> 'message_id')::uuid
    where e.kind = 'message.received' and m.phone_e164 = ${phone}`;

async function oneRun(tx: Tx, phone: string) {
  await switchAutomations(tx, true);
  const admin = await userId(tx, USERS.admin.email);
  const trigger = { kind: 'message', match: { kind: 'any' } };
  const steps = [{ kind: 'wait', key: 'w', span: { kind: 'minutes', minutes: 5 } }];
  const auto = await liveAutomation(tx, { trigger, steps, by: admin });
  const c = await contactFor(tx, phone);
  return { auto, c, admin };
}

test.describe('crm automation trigger and counts (20270102000230-240)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an inbound message makes one event with a valid id; markers, old rows and quiet copies none', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, true);
      await contactFor(tx, A);
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${A}, 'hi')`;
      await tx`insert into public.messages (direction, phone_e164, body, interactive_payload)
        values ('inbound', ${A}, '', ${tx.json({ type: 'reaction' })})`;
      await tx`insert into public.messages (direction, phone_e164, body, created_at)
        values ('inbound', ${A}, 'old', now() - interval '3 days')`;
      await tx`select set_config('app.quiet_import', 'on', true)`;
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${A}, 'q')`;
      const events = await received(tx, A);
      expect(events).toHaveLength(1);
      expect(events[0]?.id).toMatch(UUID);
    });
  });

  test('a failing reader never fails the inbound insert', async () => {
    await rolledBack(async (tx) => {
      await contactFor(tx, A);
      await tx`create or replace function public.crm_automations_on() returns boolean
        language plpgsql as $$ begin raise exception 'broken reader'; end $$`;
      const [m] = await tx<{ id: string }[]>`insert into public.messages
        (direction, phone_e164, body) values ('inbound', ${A}, 'still stored') returning id`;
      expect(m?.id).toBeTruthy();
    });
  });

  test('the job counts the starts of the last hour per automation', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`insert into public.crm_automation_runs (automation_id, version_id, contact_id,
          event_key, state, once, started_at)
        select id, live_version, ${c.id}, 'many:' || g, 'done', false, now() - interval '5 minutes'
        from public.crm_automations, generate_series(1, 201) g where id = ${auto}`;
      const [s] = await tx<{ starts: number }[]>`select starts from
        public.crm_automation_starts(now() - interval '1 hour') where automation_id = ${auto}`;
      expect(s?.starts).toBe(201);
      const [h] = await tx<{ a: boolean; b: boolean }[]>`select
        public.crm_automation_halt(${auto}, 'too_many_starts') as a,
        public.crm_automation_halt(${auto}, 'too_many_starts') as b`;
      expect(h).toEqual({ a: true, b: false });
    });
  });

  test('the claim over 5,000 runs reads an index, not the table', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`insert into public.crm_automation_runs (automation_id, version_id, contact_id,
          event_key, state, once, due_at)
        select id, live_version, ${c.id}, 'big:' || g, 'done', false, now()
        from public.crm_automations, generate_series(1, 5000) g where id = ${auto}`;
      await tx`analyze public.crm_automation_runs`;
      const plan = await tx<{ 'QUERY PLAN': string }[]>`explain select r.id
        from public.crm_automation_runs r
        where (r.state = 'waiting' and r.due_at <= now())
           or (r.state = 'working' and r.lease_until < now())`;
      expect(plan.map((p) => p['QUERY PLAN']).join('\n')).not.toContain('Seq Scan');
    });
  });
});
