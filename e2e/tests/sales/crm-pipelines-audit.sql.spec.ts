import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { pipelineOf } from '../../support/sales/crm-pipeline/deals';

// docs/77-crm-pipeline-plan «Custom pipelines and deals» (migration 20261230000160, R-NFR-03): a
// rename keeps the old name beside the new one in the audit log, and a change of order is logged
// with the order before and after. Rolled back; database only.

interface Audit {
  action: string;
  before: unknown;
  after: unknown;
}

const audits = (tx: Tx, input: { entity: string; id: string }) => tx<Audit[]>`select action,
  before, after from public.audit_log where entity = ${input.entity}
    and entity_id = ${input.id} order by at, action`;

const shift = (tx: Tx, input: { fn: string; viewer: string; id: string; step: number }) =>
  tx`select ${tx(`public.${input.fn}`)}(${input.viewer}::uuid, ${input.id}::uuid,
    ${input.step}::int)`;

test.describe('the audit of pipelines and stages (20261230000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a rename logs the old name and the new one', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const p = await pipelineOf(tx, ['أولى']);
      const stage = p.stages[0] ?? '';
      const [old] = await tx<{ name: string }[]>`select name from public.pipelines
        where id = ${p.id}`;
      await tx`select public.crm_pipeline_save(${admin}::uuid, ${p.id}::uuid, ' مسار جديد ')`;
      await tx`select public.crm_stage_save(${admin}::uuid, ${p.id}::uuid, ${stage}::uuid,
        'مرحلة جديدة')`;
      expect(await audits(tx, { entity: 'pipelines', id: p.id })).toEqual([
        { action: 'update', before: { name: old?.name }, after: { name: 'مسار جديد' } },
      ]);
      expect(await audits(tx, { entity: 'pipeline_stages', id: stage })).toEqual([
        { action: 'update', before: { name: 'أولى' }, after: { name: 'مرحلة جديدة' } },
      ]);
    });
  });

  test('a change of order logs the order before and after; an edge logs nothing', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const p = await pipelineOf(tx, ['أولى', 'ثانية', 'ثالثة']);
      const [one = '', two = '', three = ''] = p.stages;
      await shift(tx, { fn: 'crm_stage_shift', viewer: admin, id: two, step: -1 });
      await shift(tx, { fn: 'crm_stage_shift', viewer: admin, id: two, step: -1 });
      expect(await audits(tx, { entity: 'pipeline_stages', id: two })).toEqual([
        {
          action: 'reorder',
          before: { order: [one, two, three] },
          after: { order: [two, one, three] },
        },
      ]);
      await tx`update public.pipelines set archived_at = now() where archived_at is null
        and id <> ${p.id}`;
      const other = await pipelineOf(tx, ['أخرى']);
      await tx`update public.pipelines set position = case when id = ${p.id} then 0 else 1 end
        where id in (${p.id}, ${other.id})`;
      await shift(tx, { fn: 'crm_pipeline_shift', viewer: admin, id: other.id, step: -1 });
      expect(await audits(tx, { entity: 'pipelines', id: other.id })).toEqual([
        {
          action: 'reorder',
          before: { order: [p.id, other.id] },
          after: { order: [other.id, p.id] },
        },
      ]);
    });
  });
});
