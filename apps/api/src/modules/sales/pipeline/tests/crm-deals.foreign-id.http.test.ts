import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { DEAL, STAGE, STAGE2 } from './deal-row.builder';

// owned-routes.json: a deal the caller may not see (its contact hidden from her in
// crm_contacts_visible, no contact and not the admin, or gone) is 404 and nothing is written:
// crm_deal_update and crm_deal_move check the viewer before any change.

const gone = { outcome: 'not_found', deal_id: null, stage_id: null };

describe('the deal routes with a deal that is not the caller’s', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => fresh(t, { pipeline: true, inbox: true, source: 'custom' }));

  it('PATCH /crm/pipeline/deals/:id: an unseen deal is 404 deal_not_found', async () => {
    t.deals.update.mockResolvedValue(gone);
    const url = `/crm/pipeline/deals/${DEAL}`;
    const res = await t.call({ method: 'PATCH', url, token: 'sales', body: { archived: true } });
    expect([res.statusCode, res.json().code]).toEqual([404, 'deal_not_found']);
    expect(t.deals.update.mock.calls[0]?.[0]).toMatchObject({ viewer: USERS.sales.id, deal: DEAL });
  });

  it('POST /crm/pipeline/deals/:id/move: an unseen deal is 404 deal_not_found', async () => {
    t.deals.move.mockResolvedValue(gone);
    const res = await t.call({
      ...{ method: 'POST', url: `/crm/pipeline/deals/${DEAL}/move`, token: 'sales' },
      body: { from: STAGE, to: STAGE2 },
    });
    expect([res.statusCode, res.json().code]).toEqual([404, 'deal_not_found']);
    expect(t.deals.move.mock.calls[0]?.[0]).toMatchObject({ viewer: USERS.sales.id, deal: DEAL });
  });
});
