import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { pipelineOf, rawDeal } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000160): managing
// pipelines needs pipeline.manage; a stage or pipeline with open deals is not archived; the last
// usable pipeline is not archived while custom is the source; up and down swap neighbours; the
// list hides open deal counts from a viewer who cannot manage. Rolled back; database only.

interface Archive {
  fn: string;
  viewer: string;
  id: string;
  custom: boolean;
}

const archive = async (tx: Tx, input: Archive) => {
  const [r] = await tx<{ r: string }[]>`select ${tx(`public.${input.fn}`)}(${input.viewer}::uuid,
    ${input.id}::uuid, ${input.custom}) as r`;
  return r?.r;
};

/** Archives every live pipeline written before this spec, so «usable» counts only its own. */
const onlyOurs = (tx: Tx) => tx`update public.pipelines set archived_at = now()
  where archived_at is null`;

test.describe('crm pipelines management (20261230000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a stage or a pipeline with open deals is refused, an empty one archived', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const p = await pipelineOf(tx, ['أولى', 'ثانية']);
      const [full = '', empty = ''] = p.stages;
      await rawDeal(tx, { pipeline: p.id, stage: full, contact: null });
      const by = { viewer: admin, custom: false };
      expect(await archive(tx, { ...by, fn: 'crm_stage_archive', id: full })).toBe(
        'stage_not_empty',
      );
      expect(await archive(tx, { ...by, fn: 'crm_pipeline_archive', id: p.id })).toBe(
        'pipeline_not_empty',
      );
      expect(await archive(tx, { ...by, fn: 'crm_stage_archive', id: empty })).toBe('archived');
    });
  });

  test('the last usable pipeline stays while custom is the source', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await onlyOurs(tx);
      const p = await pipelineOf(tx, ['وحيدة']);
      const stage = p.stages[0] ?? '';
      const on = { viewer: admin, custom: true };
      expect(await archive(tx, { ...on, fn: 'crm_stage_archive', id: stage })).toBe(
        'pipeline_in_use',
      );
      expect(await archive(tx, { ...on, fn: 'crm_pipeline_archive', id: p.id })).toBe(
        'pipeline_in_use',
      );
      await pipelineOf(tx, ['أخرى']);
      expect(await archive(tx, { ...on, fn: 'crm_pipeline_archive', id: p.id })).toBe('archived');
    });
  });

  test('up and down swap neighbours; the edges do nothing', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const p = await pipelineOf(tx, ['أ', 'ب', 'ج']);
      const [a = '', b = '', c = ''] = p.stages;
      await tx`select public.crm_stage_shift(${admin}::uuid, ${c}::uuid, -1)`;
      const [edge] = await tx<{ r: string | null }[]>`select public.crm_stage_shift(
        ${admin}::uuid, ${a}::uuid, -1) as r`;
      expect(edge?.r).toBeNull();
      const order = await tx<{ id: string }[]>`select id from public.pipeline_stages
        where pipeline_id = ${p.id} order by position`;
      expect(order.map((o) => o.id)).toEqual([a, c, b]);
    });
  });

  test('sales cannot manage, and see no open deal counts', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'pipelines-sales', role: 'sales' });
      const p = await pipelineOf(tx, ['أولى']);
      const [saved] = await tx<{ id: string | null }[]>`select public.crm_pipeline_save(
        ${sales}::uuid, null, 'مسار') as id`;
      expect(saved?.id).toBeNull();
      expect(
        await archive(tx, { fn: 'crm_pipeline_archive', viewer: sales, id: p.id, custom: false }),
      ).toBe('forbidden');
      const rows = async (viewer: string) => tx<{ open_deals: number | null }[]>`select open_deals
        from public.crm_pipelines_list(${viewer}::uuid) where pipeline_id = ${p.id}`;
      expect(await rows(sales)).toEqual([{ open_deals: null }]);
      expect(await rows(admin)).toEqual([{ open_deals: 0 }]);
    });
  });
});
