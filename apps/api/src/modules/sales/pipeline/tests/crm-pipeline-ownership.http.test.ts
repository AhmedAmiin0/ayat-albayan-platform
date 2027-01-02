import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «Who sees and moves»: while ownership is enforced a sales viewer moves
// only leads with her own leads.assigned_to (403 not_your_lead); the admin is never locked.

const url = `/crm/pipeline/leads/${LEAD}/move`;
const body = { from: 'new', to: 'contacted' };

describe('moving with ownership enforced', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    fresh(t, { pipeline: true, inbox: true });
    t.ownership.enforced.mockResolvedValue(true);
    t.repo.move.mockResolvedValue('contacted');
  });

  it.each([
    ['her own lead', USERS.sales.id, 200],
    ['another person’s lead', USERS.sales2.id, 403],
    ['an unowned lead', null, 403],
  ] as const)('sales: %s', async (_label, owner, status) => {
    t.repo.cards.mockResolvedValue([aCardRow().assignedTo(owner).build()]);
    const res = await t.call({ method: 'POST', url, token: 'sales', body });
    expect(res.statusCode).toBe(status);
  });

  it('the admin moves any lead and is never asked about ownership', async () => {
    t.repo.cards.mockResolvedValue([aCardRow().assignedTo(USERS.sales2.id).build()]);
    expect((await t.call({ method: 'POST', url, body })).statusCode).toBe(200);
    expect(t.ownership.enforced).not.toHaveBeenCalled();
  });

  it('marks the cards locked with their reason on the board', async () => {
    t.repo.cards.mockResolvedValue([
      aCardRow().assignedTo(USERS.sales2.id).build(),
      aCardRow().withId('e1000000-0000-4000-8000-000000000002').build(),
    ]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline', token: 'sales' });
    expect(res.json().stages[0].cards.map((c: { locked: string }) => c.locked)).toEqual([
      'other_owner',
      'no_owner',
    ]);
  });

  it('nobody is locked while ownership is not enforced', async () => {
    t.ownership.enforced.mockResolvedValue(false);
    t.repo.cards.mockResolvedValue([aCardRow().assignedTo(USERS.sales2.id).build()]);
    expect((await t.call({ method: 'POST', url, token: 'sales', body })).statusCode).toBe(200);
  });
});
