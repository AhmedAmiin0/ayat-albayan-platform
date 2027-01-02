import { dealWriteResultSchema } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { CONTACT, DEAL, PIPE, STAGE, STAGE2 } from './deal-row.builder';

// docs/77-crm-pipeline-plan «Custom pipelines and deals»: each SQL outcome maps to one answer.
// A move is free within its pipeline, by compare-and-set: already there is 200 moved:false, moved
// meanwhile is 409 stage_changed with the current stage. Nothing touches a lead or a message.

const done = (outcome: string, stage: string | null = STAGE) => ({
  outcome,
  deal_id: DEAL,
  stage_id: stage,
});
const CREATE = { pipeline_id: PIPE, stage_id: STAGE, contact_id: CONTACT, title: '  باقة  ' };
const moveUrl = `/crm/pipeline/deals/${DEAL}/move`;
const patchUrl = `/crm/pipeline/deals/${DEAL}`;

describe('the deal writes', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true, source: 'custom' });
  });

  const create = () => t.call({ method: 'POST', url: '/crm/pipeline/deals', body: CREATE });
  const move = (token: 'admin' | 'sales' = 'admin') =>
    t.call({ method: 'POST', url: moveUrl, token, body: { from: STAGE, to: STAGE2 } });

  it('creates a deal: 201 with its stage, the title trimmed, the viewer passed', async () => {
    t.deals.create.mockResolvedValue(done('created'));
    const res = await create();
    expect(res.statusCode).toBe(201);
    expect(dealWriteResultSchema.parse(res.json())).toEqual({
      deal_id: DEAL,
      stage_id: STAGE,
      moved: true,
    });
    expect(t.deals.create).toHaveBeenCalledWith({
      ...{ viewer: USERS.admin.id, pipeline: PIPE, stage: STAGE, contact: CONTACT },
      title: 'باقة',
    });
  });

  it.each([
    ['contact_missing', 404, 'contact_missing'],
    ['stage_missing', 409, 'stage_missing'],
    ['forbidden', 403, 'pipeline_forbidden'],
  ])('create answers %s as %i %s', async (outcome, status, code) => {
    t.deals.create.mockResolvedValue(done(outcome, null));
    const res = await create();
    expect([res.statusCode, res.json().code]).toEqual([status, code]);
  });

  it('moves a deal: 200 moved:true; already there: 200 moved:false', async () => {
    t.deals.move.mockResolvedValue(done('moved', STAGE2));
    const moved = await move('sales');
    expect([moved.statusCode, moved.json()]).toEqual([
      200,
      { deal_id: DEAL, stage_id: STAGE2, moved: true },
    ]);
    expect(t.deals.move).toHaveBeenCalledWith({
      ...{ viewer: USERS.sales.id, deal: DEAL, from: STAGE, to: STAGE2 },
    });
    t.deals.move.mockResolvedValue(done('same', STAGE2));
    const same = await move();
    expect([same.statusCode, same.json()]).toEqual([
      200,
      { deal_id: DEAL, stage_id: STAGE2, moved: false },
    ]);
  });

  it('a deal moved meanwhile is 409 stage_changed with its current stage', async () => {
    const now = 'd2000000-0000-4000-8000-000000000003';
    t.deals.move.mockResolvedValue(done('stage_changed', now));
    const res = await move();
    expect([res.statusCode, res.json()]).toMatchObject([
      409,
      { code: 'stage_changed', stage: now },
    ]);
  });

  it.each([
    ['not_found', 404, 'deal_not_found'],
    ['stage_missing', 409, 'stage_missing'],
    ['forbidden', 403, 'pipeline_forbidden'],
  ])('move answers %s as %i %s', async (outcome, status, code) => {
    t.deals.move.mockResolvedValue(done(outcome, null));
    const res = await move();
    expect([res.statusCode, res.json().code]).toEqual([status, code]);
  });

  it('renames or archives a deal, one change at a time', async () => {
    t.deals.update.mockResolvedValue(done('saved'));
    const renamed = await t.call({ method: 'PATCH', url: patchUrl, body: { title: ' جديد ' } });
    expect([renamed.statusCode, renamed.json()]).toEqual([
      200,
      { deal_id: DEAL, stage_id: STAGE, moved: false },
    ]);
    await t.call({ method: 'PATCH', url: patchUrl, body: { archived: true } });
    expect(t.deals.update.mock.calls.map(([ask]) => ask)).toEqual([
      { viewer: USERS.admin.id, deal: DEAL, title: 'جديد', archive: false },
      { viewer: USERS.admin.id, deal: DEAL, title: null, archive: true },
    ]);
    const both = await t.call({
      ...{ method: 'PATCH', url: patchUrl },
      body: { title: 'x', archived: true },
    });
    expect(both.statusCode).toBe(400);
  });

  it('a deal gone or hidden is 404 deal_not_found on a change', async () => {
    t.deals.update.mockResolvedValue(done('not_found', null));
    const res = await t.call({ method: 'PATCH', url: patchUrl, body: { archived: true } });
    expect([res.statusCode, res.json().code]).toEqual([404, 'deal_not_found']);
  });
});
