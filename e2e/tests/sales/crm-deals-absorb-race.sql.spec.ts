import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import { userId, type Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { contactIdOf, guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { dropDeals, race } from '../../support/sales/crm-pipeline/deal-race';
import { contactOfDeal, createDeal, pipelineOf } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migrations 20261230000150, 170): a deal
// created while a lead's number becomes a family's either holds the lead's contact first, and the
// absorb waits and then moves the new deal to the family, or waits for the absorb and finds the
// contact emptied (404). Two real sessions; committed rows are deleted.

const LEAD_PHONE = '+966500006541';
const MAIN = '+966500006542';

interface World {
  admin: string;
  old: string;
  family: string;
  guardian: string;
  pipeline: string;
  stage: string;
}

async function onLead(run: (sql: Sql, w: World) => Promise<void>): Promise<void> {
  await withSql(async (sql) => {
    const w = await sql.begin(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await lead(tx, { phone: LEAD_PHONE, name: 'عميل سابق' });
      const g = await guardian(tx, { phone: MAIN, name: 'ولي أمر السباق' });
      const p = await pipelineOf(tx, ['أولى']);
      const old = await contactIdOf(tx, LEAD_PHONE);
      const family = await contactIdOf(tx, MAIN);
      return { admin, old, family, guardian: g, pipeline: p.id, stage: p.stages[0] ?? '' };
    });
    try {
      await run(sql, w);
    } finally {
      await dropDeals(sql, { ...w, phones: [LEAD_PHONE, MAIN] });
    }
  });
}

const secondNumber = (w: World) => (tx: Tx) =>
  tx`insert into public.guardian_phones (phone_e164, guardian_id)
    values (${LEAD_PHONE}, ${w.guardian})`;

test.describe('a deal created during an absorb (20261230000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the deal first: the absorb waits, then moves it to the family', async () => {
    await onLead(async (sql, w) => {
      let deal = '';
      await race(
        sql,
        async (tx) => {
          deal = (await createDeal(tx, { viewer: w.admin, ...w, contact: w.old })).deal_id ?? '';
        },
        secondNumber(w),
      );
      expect(await sql.begin((tx) => contactOfDeal(tx, deal))).toBe(w.family);
    });
  });

  test('the absorb first: the deal waits, then finds the contact emptied', async () => {
    await onLead(async (sql, w) => {
      let outcome = '';
      await race(sql, secondNumber(w), async (tx) => {
        outcome = (await createDeal(tx, { viewer: w.admin, ...w, contact: w.old })).outcome;
      });
      expect(outcome).toBe('contact_missing');
    });
  });
});
