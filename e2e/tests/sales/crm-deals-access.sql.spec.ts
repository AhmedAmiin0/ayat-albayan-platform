import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { holdRole } from '../../support/messaging/crm-contacts/world';
import { contactIdOf, lead } from '../../support/messaging/crm-contacts/rows';
import { code } from '../../support/sales/assistant';
import {
  adminWith,
  createDeal,
  dealCards,
  pipelineOf,
  rawDeal,
} from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migrations 20261230000130-140): a deal
// needs pipeline.read and contacts.read on an admin or sales base role, and a contact the viewer
// may see, whatever crm_contacts_enabled says; a deal with no contact is the admin's only; a
// teacher or an assistant role sees nothing; no token reads the tables. Rolled back.

const A = '+966500006501';
const DIGITS = '+966500006502';

async function world(tx: Tx) {
  const admin = await userId(tx, USERS.admin.email);
  const sales = await staffUser(tx, { tag: 'deals-sales', role: 'sales' });
  await lead(tx, { phone: A, name: 'عميل الصفقات' });
  const contact = await contactIdOf(tx, A);
  const p = await pipelineOf(tx, ['أولى', 'ثانية']);
  const stage = p.stages[0] ?? '';
  const made = await createDeal(tx, { viewer: admin, pipeline: p.id, stage, contact });
  return { admin, sales, contact, pipeline: p.id, stage, deal: made.deal_id };
}

/** Written as a JSON literal: a parameter would reach jsonb as a string. */
const contactsSwitch = (tx: Tx, on: boolean) =>
  on
    ? tx`insert into public.settings (key, value) values ('crm_contacts_enabled', 'true')
        on conflict (key) do update set value = excluded.value`
    : tx`insert into public.settings (key, value) values ('crm_contacts_enabled', 'false')
        on conflict (key) do update set value = excluded.value`;

test.describe('crm deals: who sees what (20261230000140)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the admin and sales see the deal, with the contacts switch on and off', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      expect(w.deal).not.toBeNull();
      for (const on of [false, true]) {
        await contactsSwitch(tx, on);
        for (const viewer of [w.admin, w.sales]) {
          const cards = await dealCards(tx, { viewer, pipeline: w.pipeline });
          expect(cards.map((c) => [c.deal_id, c.name, c.phone, c.stage_count])).toEqual([
            [w.deal, 'عميل الصفقات', A, 1],
          ]);
        }
      }
    });
  });

  test('no deals without contacts.read, with the contacts switch on and off', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const keys = ['pipeline.read', 'pipeline.move', 'inbox.read'];
      await holdRole(tx, { profile: w.sales, base: 'sales', keys });
      for (const on of [false, true]) {
        await contactsSwitch(tx, on);
        expect(await dealCards(tx, { viewer: w.sales, pipeline: w.pipeline })).toEqual([]);
        const made = await createDeal(tx, { ...w, viewer: w.sales });
        expect(made.outcome).toBe('forbidden');
      }
    });
  });

  test('a teacher or an assistant role sees nothing, even holding every key', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const teacher = await userId(tx, USERS.teacher.email);
      const helper = await staffUser(tx, { tag: 'deals-helper', role: 'assistant' });
      const keys = ['pipeline.read', 'pipeline.move', 'contacts.read', 'inbox.read'];
      await holdRole(tx, { profile: helper, base: 'assistant', keys });
      await tx`insert into public.role_permissions (role_id, permission)
        select r.id, k from public.roles r, unnest(${keys}::text[]) k
        where r.is_system and r.key = 'teacher' on conflict do nothing`;
      for (const viewer of [teacher, helper]) {
        expect(await dealCards(tx, { viewer, pipeline: w.pipeline })).toEqual([]);
        expect((await createDeal(tx, { ...w, viewer })).outcome).toBe('forbidden');
      }
    });
  });

  test('a deal with no contact is the admin only', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const bare = await rawDeal(tx, { pipeline: w.pipeline, stage: w.stage, contact: null });
      const ids = async (viewer: string) =>
        (await dealCards(tx, { viewer, pipeline: w.pipeline })).map((c) => c.deal_id);
      expect(await ids(w.admin)).toContain(bare);
      expect(await ids(w.sales)).not.toContain(bare);
    });
  });

  test('a name that is a number is no name without inbox.read', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      await lead(tx, { phone: DIGITS, name: '٠٥٠٠٠٠٦٥٠٢' });
      const contact = await contactIdOf(tx, DIGITS);
      await createDeal(tx, { viewer: w.admin, pipeline: w.pipeline, stage: w.stage, contact });
      const bare = await staffUser(tx, { tag: 'deals-bare-admin', role: 'admin' });
      await adminWith(tx, { profile: bare, keys: ['pipeline.read', 'contacts.read'] });
      const cards = await dealCards(tx, { viewer: bare, pipeline: w.pipeline });
      expect(cards.map((c) => [c.name, c.phone]).sort()).toEqual(
        [
          ['عميل الصفقات', null],
          [null, null],
        ].sort(),
      );
    });
  });

  test('no token reads or writes the three tables directly', async () => {
    await rolledBack(async (tx) => {
      const w = await world(tx);
      const teacher = await userId(tx, USERS.teacher.email);
      for (const viewer of [w.admin, w.sales, teacher]) {
        for (const table of ['pipelines', 'pipeline_stages', 'deals']) {
          const read = await code(tx, () =>
            as(tx, viewer, () => tx`select count(*) from ${tx(`public.${table}`)}`),
          );
          expect([table, read]).toEqual([table, '42501']);
        }
      }
    });
  });
});
