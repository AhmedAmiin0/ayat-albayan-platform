import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  contactFor,
  liveAutomation,
  newTag,
  runsOf,
  switchAutomations,
} from './crm-automation.helpers';

// Migrations 20270102000210-220: who and what starts a run. An import's tag starts nothing, an
// automation's tag starts one level down and the fourth level nothing, one event key makes one
// run, rule 2 keeps staff and students' numbers out, and the switch off writes nothing. Real
// database, rolled back.

const A = '+966500077201';
const B = '+966500077202';

const tagged = (tag: string) => ({ kind: 'tag_added', tag_id: tag });

test.describe('crm automation starts (20270102000220)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a person’s tag starts one run; the same event twice still one', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, true);
      const admin = await userId(tx, USERS.admin.email);
      const tag = await newTag(tx, 'e2e-start');
      const auto = await liveAutomation(tx, { trigger: tagged(tag), by: admin });
      const c = await contactFor(tx, A);
      await tx`select public.crm_contacts_tag_one(${c.id}, ${tag}, ${admin})`;
      const facts = tx.json({ tag_id: tag });
      await tx`select public.crm_automation_start('tag_added', 'tag:e1', ${c.id}, ${facts})`;
      await tx`select public.crm_automation_start('tag_added', 'tag:e1', ${c.id}, ${facts})`;
      expect((await runsOf(tx, auto)).map((r) => r.depth)).toEqual([1]);
    });
  });

  test('an imported tag starts nothing', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, true);
      const admin = await userId(tx, USERS.admin.email);
      const tag = await newTag(tx, 'e2e-import');
      const auto = await liveAutomation(tx, { trigger: tagged(tag), by: admin });
      const c = await contactFor(tx, A);
      await tx`select public.crm_contacts_tag_via(${c.id}, ${tag}, ${admin}, 'import', null)`;
      await tx`select public.crm_automation_start('tag_added', 'tag:i1', ${c.id},
        ${tx.json({ tag_id: tag })})`;
      expect(await runsOf(tx, auto)).toEqual([]);
    });
  });

  test('an automation’s tag starts one level down; the fourth level starts nothing', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, true);
      const admin = await userId(tx, USERS.admin.email);
      const c = await contactFor(tx, A);
      const depths: number[] = [];
      for (const depth of [3, 4]) {
        const tag = await newTag(tx, `e2e-depth-${depth}`);
        const auto = await liveAutomation(tx, { trigger: tagged(tag), by: admin });
        const [cause] = await tx<{ id: string }[]>`insert into public.crm_automation_runs
          (automation_id, version_id, contact_id, event_key, state, depth, once)
          select id, live_version, ${c.id}, 'cause', 'done', ${depth - 1}, false
          from public.crm_automations where id = ${auto} returning id`;
        await tx`select public.crm_contacts_tag_via(${c.id}, ${tag}, ${admin}, 'automation',
          ${cause?.id ?? null})`;
        await tx`select public.crm_automation_start('tag_added', ${`tag:d${depth}`}, ${c.id},
          ${tx.json({ tag_id: tag })})`;
        depths.push(...(await runsOf(tx, auto)).map((r) => r.depth));
      }
      // The cause rows sit in the same automations: [2, 3] then [3] with no fourth level.
      expect(depths).toEqual([2, 3, 3]);
    });
  });

  test('a staff member’s or a student’s number is never in a run', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, true);
      const admin = await userId(tx, USERS.admin.email);
      const tag = await newTag(tx, 'e2e-who');
      const auto = await liveAutomation(tx, { trigger: tagged(tag), by: admin });
      const staff = await contactFor(tx, A);
      await tx`update public.profiles set phone_e164 = ${A} where id = ${admin}`;
      const student = await contactFor(tx, B);
      const [g] = await tx<{ id: string }[]>`select id from public.guardians limit 1`;
      const [s] = await tx<{ id: string }[]>`select id from public.students s
        where not exists (select 1 from public.guardian_phones p where p.student_id = s.id) limit 1`;
      await tx`insert into public.guardian_phones (guardian_id, phone_e164, student_id)
        values (${g?.id ?? null}, ${B}, ${s?.id ?? null})`;
      for (const c of [staff, student]) {
        await tx`select public.crm_contacts_tag_one(${c.id}, ${tag}, ${admin})`;
        await tx`select public.crm_automation_start('tag_added', ${`tag:${c.id}`}, ${c.id},
          ${tx.json({ tag_id: tag })})`;
      }
      expect(await runsOf(tx, auto)).toEqual([]);
    });
  });

  test('with the section off nothing starts and an inbound message makes no event', async () => {
    await rolledBack(async (tx) => {
      await switchAutomations(tx, false);
      const admin = await userId(tx, USERS.admin.email);
      const tag = await newTag(tx, 'e2e-off');
      const auto = await liveAutomation(tx, { trigger: tagged(tag), by: admin });
      const c = await contactFor(tx, A);
      await tx`select public.crm_contacts_tag_one(${c.id}, ${tag}, ${admin})`;
      await tx`select public.crm_automation_start('tag_added', 'tag:off', ${c.id},
        ${tx.json({ tag_id: tag })})`;
      await tx`insert into public.messages (direction, phone_e164, body) values ('inbound', ${A}, 'x')`;
      const [e] = await tx<{ n: number }[]>`select count(*)::int as n from public.domain_events d
        join public.messages m on m.id = (d.payload ->> 'message_id')::uuid
        where d.kind = 'message.received' and m.phone_e164 = ${A}`;
      expect({ runs: await runsOf(tx, auto), events: e?.n }).toEqual({ runs: [], events: 0 });
    });
  });

  test('a published version never changes', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const auto = await liveAutomation(tx, { trigger: tagged(await newTag(tx, 'v')), by: admin });
      await tx`savepoint s`;
      const err = await tx`update public.crm_automation_versions set no = 2
        where automation_id = ${auto}`.catch((e: unknown) => e);
      await tx`rollback to savepoint s`;
      expect(String(err)).toContain('never changes');
    });
  });
});
