import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import { userId, type Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { contactIdOf, lead } from '../../support/messaging/crm-contacts/rows';
import { dropDeals, race } from '../../support/sales/crm-pipeline/deal-race';
import { createDeal, moveDeal, pipelineOf, rawDeal } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migrations 20261230000150, 160): a deal
// write locks its pipeline, then its stage, for share; an archive locks them for update. So an
// archive either waits for the write and then finds the deal, or the write waits and is refused:
// never a live deal in an archived pipeline or stage. Two real sessions; committed rows deleted.

const PHONE = '+966500006541';

interface World {
  admin: string;
  contact: string;
  pipeline: string;
  one: string;
  two: string;
}

async function onPipeline(run: (sql: Sql, w: World) => Promise<void>): Promise<void> {
  await withSql(async (sql) => {
    const w = await sql.begin(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await lead(tx, { phone: PHONE, name: 'عميل الأرشفة' });
      const p = await pipelineOf(tx, ['أولى', 'ثانية']);
      const [one = '', two = ''] = p.stages;
      return { admin, contact: await contactIdOf(tx, PHONE), pipeline: p.id, one, two };
    });
    try {
      await run(sql, w);
    } finally {
      await dropDeals(sql, { pipeline: w.pipeline, phones: [PHONE] });
    }
  });
}

const archive = async (tx: Tx, input: { fn: string; viewer: string; id: string }) => {
  const [r] = await tx<{ r: string }[]>`select ${tx(`public.${input.fn}`)}(${input.viewer}::uuid,
    ${input.id}::uuid, false) as r`;
  return r?.r ?? '';
};

const liveInArchived = async (sql: Sql, pipeline: string) => {
  const [r] = await sql<{ n: number }[]>`select count(*)::int as n from public.deals d
    join public.pipelines p on p.id = d.pipeline_id
    join public.pipeline_stages s on s.id = d.stage_id
    where d.pipeline_id = ${pipeline} and d.archived_at is null
      and (p.archived_at is not null or s.archived_at is not null)`;
  return r?.n ?? -1;
};

test.describe('a deal written while its pipeline or stage is archived (150, 160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the create first: the archive waits, then finds the deal', async () => {
    await onPipeline(async (sql, w) => {
      let answer = '';
      await race(
        sql,
        (tx) => createDeal(tx, { viewer: w.admin, ...w, stage: w.one }),
        async (tx) => {
          answer = await archive(tx, {
            fn: 'crm_pipeline_archive',
            viewer: w.admin,
            id: w.pipeline,
          });
        },
      );
      expect(answer).toBe('pipeline_not_empty');
      expect(await liveInArchived(sql, w.pipeline)).toBe(0);
    });
  });

  test('the archive first: the create waits, then is refused', async () => {
    await onPipeline(async (sql, w) => {
      let outcome = '';
      await race(
        sql,
        (tx) => archive(tx, { fn: 'crm_pipeline_archive', viewer: w.admin, id: w.pipeline }),
        async (tx) => {
          outcome = (await createDeal(tx, { viewer: w.admin, ...w, stage: w.one })).outcome;
        },
      );
      expect(outcome).toBe('stage_missing');
      expect(await liveInArchived(sql, w.pipeline)).toBe(0);
    });
  });

  test('the move first: the stage archive waits, then finds the deal', async () => {
    await onPipeline(async (sql, w) => {
      const deal = await sql.begin((tx) => rawDeal(tx, { ...w, stage: w.one }));
      let answer = '';
      await race(
        sql,
        (tx) => moveDeal(tx, { viewer: w.admin, deal, from: w.one, to: w.two }),
        async (tx) => {
          answer = await archive(tx, { fn: 'crm_stage_archive', viewer: w.admin, id: w.two });
        },
      );
      expect(answer).toBe('stage_not_empty');
      expect(await liveInArchived(sql, w.pipeline)).toBe(0);
    });
  });

  test('the stage archive first: the move waits, then is refused', async () => {
    await onPipeline(async (sql, w) => {
      const deal = await sql.begin((tx) => rawDeal(tx, { ...w, stage: w.one }));
      let outcome = '';
      await race(
        sql,
        (tx) => archive(tx, { fn: 'crm_stage_archive', viewer: w.admin, id: w.two }),
        async (tx) => {
          outcome = (await moveDeal(tx, { viewer: w.admin, deal, from: w.one, to: w.two })).outcome;
        },
      );
      expect(outcome).toBe('stage_missing');
      expect(await liveInArchived(sql, w.pipeline)).toBe(0);
    });
  });
});
