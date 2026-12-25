import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { merge, twoLeads } from '../../support/messaging/crm-contacts/merge';
import { message } from '../../support/messaging/crm-inbox/rows';
import { contactOfDeal, pipelineOf, rawDeal } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000170): whenever a
// contact is emptied, its deals move to the receiving contact in the same transaction: a merge
// (whose snapshot lists them) and a lead whose number becomes a family's. A removed contact sets
// the deal's contact to null and never stops an inbound message. Rolled back; database only.

const LEAD_PHONE = '+966500006521';
const MAIN = '+966500006522';

async function stageOf(tx: Tx): Promise<{ pipeline: string; stage: string }> {
  const p = await pipelineOf(tx, ['أولى']);
  return { pipeline: p.id, stage: p.stages[0] ?? '' };
}

test.describe('crm deals follow their contact (20261230000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a merge moves every deal to the kept contact and lists them in the snapshot', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const pair = await twoLeads(tx);
      const at = await stageOf(tx);
      const first = await rawDeal(tx, { ...at, contact: pair.merged });
      const second = await rawDeal(tx, { ...at, contact: pair.merged });
      const own = await rawDeal(tx, { ...at, contact: pair.kept });
      expect(await merge(tx, { kept: pair.kept, merged: pair.merged, by: admin })).toBe('merged');
      for (const d of [first, second, own]) expect(await contactOfDeal(tx, d)).toBe(pair.kept);
      const [m] = await tx<{ deals: string[] }[]>`select snapshot -> 'deals' as deals
        from public.contact_merges where merged_id = ${pair.merged}`;
      expect(m?.deals).toEqual([first, second].sort());
    });
  });

  test("a lead whose number becomes a family's hands its deals to the family", async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD_PHONE, name: 'عميل سابق' });
      const old = await contactIdOf(tx, LEAD_PHONE);
      await guardian(tx, { phone: MAIN, name: 'ولي أمر الصفقات' });
      const family = await contactIdOf(tx, MAIN);
      const deal = await rawDeal(tx, { ...(await stageOf(tx)), contact: old });
      await tx`insert into public.guardian_phones (phone_e164, guardian_id)
        select ${LEAD_PHONE}, k.guardian_id from public.contacts k where k.id = ${family}`;
      expect(await contactIdOf(tx, LEAD_PHONE)).toBe(family);
      expect(await contactOfDeal(tx, deal)).toBe(family);
      const [left] = await tx<{ n: number }[]>`select count(*)::int as n from public.deals d
        join public.contacts c on c.id = d.contact_id where c.emptied_at is not null`;
      expect(left?.n).toBe(0);
    });
  });

  test('a removed contact leaves the deal with no contact; a message still comes in', async () => {
    await rolledBack(async (tx) => {
      await lead(tx, { phone: LEAD_PHONE });
      const contact = await contactIdOf(tx, LEAD_PHONE);
      const deal = await rawDeal(tx, { ...(await stageOf(tx)), contact });
      await tx`update public.conversations set contact_id = null where contact_id = ${contact}`;
      await tx`delete from public.contact_identities where contact_id = ${contact}`;
      await tx`delete from public.contacts where id = ${contact}`;
      expect(await contactOfDeal(tx, deal)).toBeNull();
      await message(tx, { phone: LEAD_PHONE, direction: 'inbound' });
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.messages
        where phone_e164 = ${LEAD_PHONE}`;
      expect(n?.n).toBe(1);
    });
  });
});
