import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «Custom pipelines and deals»: crm_pipeline_source is written only by
// PUT /admin/crm/pipeline/source (settings.write, audited); custom is refused while no pipeline
// is usable. The lead routes answer 409 source_changed while custom is the source.

const LEAD_ROUTES = [
  { method: 'GET', url: '/crm/pipeline' },
  { method: 'GET', url: '/crm/pipeline/cards?stage=new' },
  { method: 'POST', url: `/crm/pipeline/leads/${LEAD}/move`, body: { from: 'new', to: 'lost' } },
] as const;
const SOURCE = { method: 'PUT', url: '/admin/crm/pipeline/source' } as const;

describe('the stage source', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true });
  });

  it.each(LEAD_ROUTES)('$method $url: 409 source_changed while custom', async (r) => {
    fresh(t, { pipeline: true, inbox: true, source: 'custom' });
    t.repo.cards.mockResolvedValue([aCardRow().build()]);
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([409, 'source_changed']);
    expect(t.repo.move).not.toHaveBeenCalled();
  });

  it('reads an unknown stored source as lead statuses', async () => {
    const stored = { ...(await t.settings.all()), crm_pipeline_source: 'kanban' };
    t.settings.all.mockResolvedValue(stored);
    expect((await t.call({ method: 'GET', url: '/crm/pipeline' })).statusCode).toBe(200);
    const deals = await t.call({ method: 'GET', url: '/crm/pipeline/custom' });
    expect(deals.json().code).toBe('source_changed');
  });

  it('refuses custom with 409 pipeline_missing while no pipeline is usable', async () => {
    t.pipelines.usable.mockResolvedValue(0);
    const res = await t.call({ ...SOURCE, body: { source: 'custom' } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'pipeline_missing']);
    expect(t.settings.write).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('writes custom once a pipeline is usable, audits it and answers the source', async () => {
    t.pipelines.usable.mockResolvedValue(1);
    const res = await t.call({ ...SOURCE, body: { source: 'custom' } });
    expect([res.statusCode, res.json()]).toEqual([200, { source: 'custom' }]);
    const written = { crm_pipeline_source: 'custom' };
    expect(t.settings.write).toHaveBeenCalledWith(written, USERS.admin.id);
    expect(t.audit.record).toHaveBeenCalledWith({
      actorId: USERS.admin.id,
      entity: 'settings',
      entityId: '00000000-0000-0000-0000-000000000000',
      action: 'crm_pipeline_source',
      before: { source: 'lead_status' },
      after: { source: 'custom' },
    });
  });

  it('goes back to lead statuses without asking for a pipeline', async () => {
    fresh(t, { pipeline: true, source: 'custom' });
    const res = await t.call({ ...SOURCE, body: { source: 'lead_status' } });
    expect([res.statusCode, res.json()]).toEqual([200, { source: 'lead_status' }]);
    expect(t.pipelines.usable).not.toHaveBeenCalled();
    expect(t.audit.record.mock.calls[0]?.[0]).toMatchObject({
      before: { source: 'custom' },
      after: { source: 'lead_status' },
    });
  });

  it('needs settings.write: sales are refused and an unknown source is 400', async () => {
    const sales = await t.call({ ...SOURCE, token: 'sales', body: { source: 'custom' } });
    expect(sales.statusCode).toBe(403);
    const bad = await t.call({ ...SOURCE, body: { source: 'kanban' } });
    expect(bad.statusCode).toBe(400);
    expect(t.settings.write).not.toHaveBeenCalled();
  });
});
