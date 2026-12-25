import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { merge, twoLeads } from '../../support/messaging/crm-contacts/merge';
import { contactIdOf, guardian, lead, newTag } from '../../support/messaging/crm-contacts/rows';
import { developBody, stateAfter } from '../../support/sales/crm-pipeline/contact-state';
import { contactOfDeal, pipelineOf, rawDeal } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000170): the merge and
// the absorb replaced there still do all their develop bodies did. Each runs on one world twice,
// once with the develop body installed and once with the new one, and every row outside deals
// that holds the contacts, the merge rows and the transaction's events must match. Rolled back.

const MERGE = developBody('20261229000165_contact_merge.sql', 'crm_contacts_merge');
const ABSORB = developBody('20261229000120_contact_ensure.sql', 'crm_contact_absorb');
const LEAD_PHONE = '+966500006561';
const MAIN = '+966500006562';

async function dealOn(tx: Tx, contact: string): Promise<string> {
  const p = await pipelineOf(tx, ['أولى']);
  return rawDeal(tx, { pipeline: p.id, stage: p.stages[0] ?? '', contact });
}

test.describe('the merge and the absorb do all they did (20261230000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a merge leaves the same rows as the develop body, and moves the deal', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const pair = await twoLeads(tx);
      const deal = await dealOn(tx, pair.merged);
      const ids = [pair.kept, pair.merged];
      const run = (sp: Tx) => merge(sp, { kept: pair.kept, merged: pair.merged, by: admin });
      const before = await stateAfter(tx, { body: MERGE, ids }, run);
      const after = await stateAfter(tx, { body: null, ids }, run);
      expect(after).toEqual(before);
      expect(JSON.stringify(after)).toContain(pair.merged);
      await run(tx);
      expect(await contactOfDeal(tx, deal)).toBe(pair.kept);
    });
  });

  test('an absorb leaves the same rows as the develop body, and moves the deal', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD_PHONE, name: 'عميل سيصبح أسرة' });
      const old = await contactIdOf(tx, LEAD_PHONE);
      const tag = await newTag(tx, 'e2e-deals-absorb');
      await tx`insert into public.contact_tags (contact_id, tag_id) values (${old}, ${tag})`;
      await tx`insert into public.contact_handles (contact_id, channel, handle)
        values (${old}, 'messenger', 'e2e.absorb.6561')`;
      await guardian(tx, { phone: MAIN, name: 'ولي أمر المقارنة' });
      const family = await contactIdOf(tx, MAIN);
      const deal = await dealOn(tx, old);
      const ids = [old, family];
      const run = (sp: Tx) => sp`insert into public.guardian_phones (phone_e164, guardian_id)
        select ${LEAD_PHONE}, k.guardian_id from public.contacts k where k.id = ${family}`;
      const before = await stateAfter(tx, { body: ABSORB, ids }, run);
      const after = await stateAfter(tx, { body: null, ids }, run);
      expect(after).toEqual(before);
      await run(tx);
      expect(await contactOfDeal(tx, deal)).toBe(family);
    });
  });
});
