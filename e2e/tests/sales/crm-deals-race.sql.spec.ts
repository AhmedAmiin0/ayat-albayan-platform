import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import { userId } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { merge } from '../../support/messaging/crm-contacts/merge';
import { contactIdOf, lead } from '../../support/messaging/crm-contacts/rows';
import { dropDeals, race } from '../../support/sales/crm-pipeline/deal-race';
import { contactOfDeal, createDeal, pipelineOf } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migrations 20261230000150, 170): a deal
// created during a merge either waits for it and then finds the merged contact gone (404), or
// holds the contact first, and the merge waits and then moves the new deal too. Two real
// sessions; committed rows are deleted.

const KEPT = '+966500006531';
const MERGED = '+966500006532';

interface World {
  admin: string;
  kept: string;
  merged: string;
  pipeline: string;
  stage: string;
}

async function onPair(run: (sql: Sql, w: World) => Promise<void>): Promise<void> {
  await withSql(async (sql) => {
    const w = await sql.begin(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await lead(tx, { phone: KEPT, name: 'عميل يبقى' });
      await lead(tx, { phone: MERGED, name: 'عميل مكرر' });
      const p = await pipelineOf(tx, ['أولى']);
      const kept = await contactIdOf(tx, KEPT);
      const merged = await contactIdOf(tx, MERGED);
      return { admin, kept, merged, pipeline: p.id, stage: p.stages[0] ?? '' };
    });
    try {
      await run(sql, w);
    } finally {
      await dropDeals(sql, { pipeline: w.pipeline, phones: [KEPT, MERGED] });
    }
  });
}

test.describe('a deal created during a merge (20261230000170)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the deal first: the merge waits, then moves it to the kept contact', async () => {
    await onPair(async (sql, w) => {
      let deal = '';
      await race(
        sql,
        async (tx) => {
          const r = await createDeal(tx, { viewer: w.admin, ...w, contact: w.merged });
          deal = r.deal_id ?? '';
        },
        (tx) => merge(tx, { kept: w.kept, merged: w.merged, by: w.admin }),
      );
      expect(await sql.begin((tx) => contactOfDeal(tx, deal))).toBe(w.kept);
    });
  });

  test('the merge first: the deal waits, then finds no contact', async () => {
    await onPair(async (sql, w) => {
      let outcome = '';
      await race(
        sql,
        (tx) => merge(tx, { kept: w.kept, merged: w.merged, by: w.admin }),
        async (tx) => {
          outcome = (await createDeal(tx, { viewer: w.admin, ...w, contact: w.merged })).outcome;
        },
      );
      expect(outcome).toBe('contact_missing');
    });
  });
});
