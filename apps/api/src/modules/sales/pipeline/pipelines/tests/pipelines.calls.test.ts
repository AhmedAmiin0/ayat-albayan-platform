import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PipelinesRepo } from '@/modules/sales/pipeline/pipelines';

const on = (fn: string, data: unknown) => {
  const t = fakeDb({ [`rpc:${fn}`]: [{ data }] });
  return { repo: new PipelinesRepo(t.db), asked: () => t.calls.flatMap((c) => c.args) };
};
const VIEWER = { viewer: 'v', id: 'x' };

describe('PipelinesRepo: each write names who asks and what', () => {
  it('the list as the viewer sees it, and how many pipelines can be used', async () => {
    const list = on('crm_pipelines_list', []);
    expect(await list.repo.list('v')).toEqual([]);
    expect(list.asked()).toEqual([{ p_viewer: 'v' }]);
    expect(await on('crm_pipelines_usable', 2).repo.usable()).toBe(2);
  });

  it('one place up or down; null when there is nowhere to go', async () => {
    const pipeline = on('crm_pipeline_shift', 'x');
    expect(await pipeline.repo.shiftPipeline({ ...VIEWER, step: -1 })).toBe('x');
    expect(pipeline.asked()).toEqual([{ p_viewer: 'v', p_id: 'x', p_step: -1 }]);
    const stage = on('crm_stage_shift', null);
    expect(await stage.repo.shiftStage({ ...VIEWER, step: 1 })).toBeNull();
    expect(stage.asked()).toEqual([{ p_viewer: 'v', p_id: 'x', p_step: 1 }]);
  });

  it('an archive answers its outcome and knows whether custom pipelines are in use', async () => {
    const pipeline = on('crm_pipeline_archive', 'in_use');
    expect(await pipeline.repo.archivePipeline({ ...VIEWER, custom: true })).toBe('in_use');
    expect(pipeline.asked()).toEqual([{ p_viewer: 'v', p_id: 'x', p_custom: true }]);
    const stage = on('crm_stage_archive', 'ok');
    expect(await stage.repo.archiveStage({ ...VIEWER, custom: false })).toBe('ok');
    expect(stage.asked()).toEqual([{ p_viewer: 'v', p_id: 'x', p_custom: false }]);
  });
});
