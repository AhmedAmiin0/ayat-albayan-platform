import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { LEAD } from './pipeline-card-row.builder';

// owned-routes.json: a lead the caller may not see (another viewer's rule in crm_pipeline_cards,
// one of the academy's own numbers, or gone) answers 404 and writes nothing.

describe('the pipeline move with a lead that is not the caller’s', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => fresh(t, { pipeline: true, inbox: true }));

  it('POST /crm/pipeline/leads/:id/move: an unseen lead is 404 and nothing is written', async () => {
    const res = await t.call({
      method: 'POST',
      url: `/crm/pipeline/leads/${LEAD}/move`,
      token: 'sales',
      body: { from: 'new', to: 'contacted' },
    });
    expect([res.statusCode, res.json().code]).toEqual([404, 'lead_not_found']);
    expect(t.repo.cards.mock.calls[0]?.[0]).toMatchObject({ viewer: USERS.sales.id, lead: LEAD });
    expect(t.repo.move).not.toHaveBeenCalled();
  });
});
