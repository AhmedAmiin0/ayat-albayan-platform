import { pipelinesViewSchema } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aPipelineList, PIPE, PIPE2, STAGE, STAGE2 } from './deal-row.builder';

// docs/77-crm-pipeline-plan «Custom pipelines and deals»: managing pipelines and stages needs
// pipeline.manage (the list pipeline.read). A save SQL refuses (null) is 404; archive passes
// whether custom is the source and maps stage_not_empty, pipeline_not_empty and pipeline_in_use
// to 409.

const pipeUrl = `/crm/pipelines/${PIPE}`;
const stageUrl = `/crm/pipelines/stages/${STAGE}`;

describe('/crm/pipelines', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, source: 'custom' });
  });

  const patch = (url: string, body: object) => t.call({ method: 'PATCH', url, body });

  it('lists every live pipeline with its stages, usable, the source and the manage right', async () => {
    t.pipelines.list.mockResolvedValue(
      aPipelineList().pipeline(PIPE, [STAGE, STAGE2]).pipeline(PIPE2, []).build(),
    );
    const view = pipelinesViewSchema.parse(
      (await t.call({ method: 'GET', url: '/crm/pipelines' })).json(),
    );
    expect(view).toMatchObject({ source: 'custom', can_manage: true });
    expect(view.pipelines.map((p) => [p.id, p.usable, p.stages.map((s) => s.id)])).toEqual([
      [PIPE, true, [STAGE, STAGE2]],
      [PIPE2, false, []],
    ]);
    expect(t.pipelines.list).toHaveBeenCalledWith(USERS.admin.id);
  });

  it('sales read the list without the manage right and cannot change it', async () => {
    const res = await t.call({ method: 'GET', url: '/crm/pipelines', token: 'sales' });
    expect(res.json()).toMatchObject({ source: 'custom', can_manage: false, pipelines: [] });
    const write = await t.call({
      method: 'POST',
      url: '/crm/pipelines',
      token: 'sales',
      body: { name: 'x' },
    });
    expect(write.statusCode).toBe(403);
    expect(t.pipelines.savePipeline).not.toHaveBeenCalled();
  });

  it('refuses the teacher and an assistant role holding the keys', async () => {
    expect(
      (await t.call({ method: 'GET', url: '/crm/pipelines', token: 'teacher' })).statusCode,
    ).toBe(403);
    t.keys.set(USERS.assistant.id, ['pipeline.read', 'pipeline.manage']);
    const res = await t.call({ method: 'GET', url: '/crm/pipelines', token: 'assistant' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'pipeline_forbidden']);
  });

  it('creates a pipeline (201) and a stage (201); a refused save is 404', async () => {
    t.pipelines.savePipeline.mockResolvedValue(PIPE);
    const made = await t.call({ method: 'POST', url: '/crm/pipelines', body: { name: ' مسار ' } });
    expect([made.statusCode, made.json()]).toEqual([201, { id: PIPE }]);
    expect(t.pipelines.savePipeline).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      id: null,
      name: 'مسار',
    });
    t.pipelines.saveStage.mockResolvedValue(STAGE);
    const stage = await t.call({ method: 'POST', url: `${pipeUrl}/stages`, body: { name: 'أول' } });
    expect([stage.statusCode, stage.json()]).toEqual([201, { id: STAGE }]);
    expect(t.pipelines.saveStage).toHaveBeenCalledWith({
      ...{ viewer: USERS.admin.id, pipeline: PIPE, id: null, name: 'أول' },
    });
    t.pipelines.saveStage.mockResolvedValue(null);
    const gone = await t.call({ method: 'POST', url: `${pipeUrl}/stages`, body: { name: 'أول' } });
    expect([gone.statusCode, gone.json().code]).toEqual([404, 'pipeline_not_found']);
  });

  it('renames and shifts a pipeline and a stage; a gone row is 404', async () => {
    t.pipelines.savePipeline.mockResolvedValue(PIPE);
    expect((await patch(pipeUrl, { name: 'جديد' })).json()).toEqual({ id: PIPE });
    expect(t.pipelines.savePipeline).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      id: PIPE,
      name: 'جديد',
    });
    t.pipelines.shiftStage.mockResolvedValue(STAGE);
    expect((await patch(stageUrl, { shift: 'down' })).statusCode).toBe(200);
    t.pipelines.shiftPipeline.mockResolvedValue(PIPE);
    await patch(pipeUrl, { shift: 'up' });
    expect(t.pipelines.shiftStage).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      id: STAGE,
      step: 1,
    });
    expect(t.pipelines.shiftPipeline).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      id: PIPE,
      step: -1,
    });
    t.pipelines.saveStage.mockResolvedValue(null);
    const gone = await patch(stageUrl, { name: 'x' });
    expect([gone.statusCode, gone.json().code]).toEqual([404, 'stage_not_found']);
  });

  it.each([
    ['stage_not_empty', 409],
    ['pipeline_in_use', 409],
    ['not_found', 404],
    ['forbidden', 403],
  ])('archiving a stage that answers %s is %i', async (outcome, status) => {
    t.pipelines.archiveStage.mockResolvedValue(outcome);
    const res = await patch(stageUrl, { archived: true });
    expect(res.statusCode).toBe(status);
  });

  it('archives a pipeline passing whether custom is the source', async () => {
    t.pipelines.archivePipeline.mockResolvedValue('archived');
    expect((await patch(pipeUrl, { archived: true })).json()).toEqual({ id: PIPE });
    fresh(t, { pipeline: true, source: 'lead_status' });
    t.pipelines.archivePipeline.mockResolvedValue('pipeline_not_empty');
    const full = await patch(pipeUrl, { archived: true });
    expect([full.statusCode, full.json().code]).toEqual([409, 'pipeline_not_empty']);
    expect(t.pipelines.archivePipeline.mock.calls[0]?.[0]).toEqual({
      ...{ viewer: USERS.admin.id, id: PIPE, custom: false },
    });
  });

  it('the last usable pipeline is 409 pipeline_in_use while custom is the source', async () => {
    t.pipelines.archivePipeline.mockResolvedValue('pipeline_in_use');
    const res = await patch(pipeUrl, { archived: true });
    expect([res.statusCode, res.json().code]).toEqual([409, 'pipeline_in_use']);
    expect(t.pipelines.archivePipeline).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      id: PIPE,
      custom: true,
    });
  });
});
