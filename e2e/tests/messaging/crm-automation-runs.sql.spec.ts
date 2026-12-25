import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactFor, liveAutomation, runsOf, switchAutomations } from './crm-automation.helpers';

// Migrations 20270102000230-240: claims, advances, ends, merges and the message trigger. The
// trigger never fails or blocks an inbound insert. Real database, rolled back.

const A = '+966500077301';
const B = '+966500077302';

async function oneRun(tx: Tx, phone: string) {
  await switchAutomations(tx, true);
  const admin = await userId(tx, USERS.admin.email);
  const trigger = { kind: 'message', match: { kind: 'any' } };
  const steps = [{ kind: 'wait', key: 'w', span: { kind: 'minutes', minutes: 5 } }];
  const auto = await liveAutomation(tx, { trigger, steps, by: admin });
  const c = await contactFor(tx, phone);
  return { auto, c, admin };
}

test.describe('crm automation runs (20270102000230)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a claim takes a due run once; an advance with the old version changes nothing', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`insert into public.crm_automation_runs (automation_id, version_id, contact_id,
          event_key, next_step, due_at, once)
        select id, live_version, ${c.id}, 'k1', 'w', now() - interval '1 minute', true
        from public.crm_automations where id = ${auto}`;
      const first = await tx<{ run_id: string; version: number }[]>`select run_id, version
        from public.crm_automation_claim(20, now())`;
      const again = await tx`select * from public.crm_automation_claim(20, now())`;
      const [run] = first;
      if (!run) throw new Error('nothing claimed');
      const step = tx.json({ step_key: 'w', outcome: 'waited', next_step: null });
      const [stale] = await tx<{ ok: boolean }[]>`select public.crm_automation_advance(
        ${run.run_id}, ${run.version - 1}, ${step}) as ok`;
      const [fresh] = await tx<{ ok: boolean }[]>`select public.crm_automation_advance(
        ${run.run_id}, ${run.version}, ${step}) as ok`;
      expect({
        claimed: first.length,
        again: again.length,
        stale: stale?.ok,
        fresh: fresh?.ok,
      }).toEqual({ claimed: 1, again: 0, stale: false, fresh: true });
      expect((await runsOf(tx, auto))[0]?.state).toBe('done');
    });
  });

  test('a reply ends the runs it came after, and the run it starts stays open', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`insert into public.crm_automation_runs (automation_id, version_id, contact_id,
          event_key, next_step, due_at, once, started_at)
        select id, live_version, ${c.id}, 'older', 'w', now(), false, now() - interval '1 hour'
        from public.crm_automations where id = ${auto}`;
      await tx`update public.crm_automations set once = false where id = ${auto}`;
      const [m] = await tx<{ id: string }[]>`insert into public.messages
        (direction, phone_e164, body, created_at) values ('inbound', ${A}, 'reply',
        now() - interval '1 minute') returning id`;
      await tx`select public.crm_automation_on_message(${m?.id ?? null})`;
      await tx`select public.crm_automation_on_message(${m?.id ?? null})`;
      const runs = await runsOf(tx, auto);
      expect(runs.map((r) => [r.state, r.end_reason])).toEqual([
        ['ended', 'replied'],
        ['waiting', null],
      ]);
    });
  });

  test('the section off switches every automation off and ends every open run', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`select public.crm_automation_start('message', 'msg:x', ${c.id},
        ${tx.json({ text: 'a', first_ever: false })})`;
      await tx`select public.crm_automation_off_all('section_off')`;
      const [a] = await tx<{ state: string }[]>`select state from public.crm_automations
        where id = ${auto}`;
      expect({ state: a?.state, runs: (await runsOf(tx, auto)).map((r) => r.end_reason) }).toEqual({
        state: 'off',
        runs: ['section_off'],
      });
    });
  });

  test('a merge moves the runs; a run the kept contact already has ends merged', async () => {
    await rolledBack(async (tx) => {
      const { auto, c } = await oneRun(tx, A);
      await tx`update public.crm_automations set once = false where id = ${auto}`;
      const other = await contactFor(tx, B);
      for (const [contact, key] of [
        [c.id, 'k'],
        [other.id, 'm'],
      ] as const) {
        await tx`select public.crm_automation_start('message', ${key}, ${contact},
          ${tx.json({ text: 'a', first_ever: false })})`;
      }
      await tx`select public.crm_automation_merge(${c.id}, ${other.id})`;
      const runs = await runsOf(tx, auto);
      expect(runs.map((r) => [r.contact_id === c.id, r.end_reason]).sort()).toEqual([
        [false, 'merged'],
        [true, null],
      ]);
    });
  });
});
