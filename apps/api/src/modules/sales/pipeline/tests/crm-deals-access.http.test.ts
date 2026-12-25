import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aPipelineList, CHAT, CONTACT, DEAL, PIPE, STAGE, STAGE2 } from './deal-row.builder';

// docs/77-crm-pipeline-plan «Custom pipelines and deals»: seeing deals needs pipeline.read AND
// contacts.read, writing pipeline.move AND contacts.read (403 contacts_required); a teacher or an
// assistant base role gets nothing; every deal route answers 409 source_changed on lead statuses.

const DEAL_ROUTES = [
  { method: 'GET', url: '/crm/pipeline/custom' },
  { method: 'GET', url: `/crm/pipeline/custom/cards?pipeline=${PIPE}&stage=${STAGE}` },
  { method: 'GET', url: `/crm/pipeline/deals?conversation=${CHAT}` },
  { method: 'GET', url: '/crm/pipeline/contacts?q=abc' },
  {
    method: 'POST',
    url: '/crm/pipeline/deals',
    body: { pipeline_id: PIPE, stage_id: STAGE, contact_id: CONTACT, title: 'باقة' },
  },
  { method: 'PATCH', url: `/crm/pipeline/deals/${DEAL}`, body: { title: 'باقة' } },
  { method: 'POST', url: `/crm/pipeline/deals/${DEAL}/move`, body: { from: STAGE, to: STAGE2 } },
] as const;

const untouched = (t: PipelineApp) => {
  for (const fn of Object.values(t.deals)) expect(fn).not.toHaveBeenCalled();
};

describe('who reaches the deal routes', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true, source: 'custom' });
    t.pipelines.list.mockResolvedValue(aPipelineList().pipeline(PIPE, [STAGE, STAGE2]).build());
  });

  it.each(DEAL_ROUTES)('$method $url: 403 contacts_required without contacts.read', async (r) => {
    t.keys.set(USERS.sales.id, ['pipeline.read', 'pipeline.move', 'inbox.read']);
    const res = await t.call({ ...r, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'contacts_required']);
    untouched(t);
  });

  it.each(DEAL_ROUTES)('$method $url: 409 source_changed on lead statuses', async (r) => {
    fresh(t, { pipeline: true, inbox: true, source: 'lead_status' });
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([409, 'source_changed']);
    untouched(t);
  });

  it.each(DEAL_ROUTES)('$method $url: the teacher and an assistant role are refused', async (r) => {
    expect((await t.call({ ...r, token: 'teacher' })).statusCode).toBe(403);
    t.keys.set(USERS.assistant.id, ['pipeline.read', 'pipeline.move', 'contacts.read']);
    const res = await t.call({ ...r, token: 'assistant' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'pipeline_forbidden']);
    untouched(t);
  });

  it('opens the deal board on mine for sales and all for the admin', async () => {
    await t.call({ method: 'GET', url: '/crm/pipeline/custom', token: 'sales' });
    await t.call({ method: 'GET', url: '/crm/pipeline/custom' });
    const modes = t.deals.cards.mock.calls.map(([ask]) => [ask.viewer, ask.mode]);
    expect(modes).toEqual([
      [USERS.sales.id, 'mine'],
      [USERS.admin.id, 'all'],
    ]);
  });

  it('shows everyone all and no filter while inbox and contacts are both off', async () => {
    fresh(t, { pipeline: true, source: 'custom' });
    t.pipelines.list.mockResolvedValue(aPipelineList().pipeline(PIPE, [STAGE]).build());
    const url = '/crm/pipeline/custom?owner=mine';
    const res = await t.call({ method: 'GET', url, token: 'sales' });
    expect(res.json()).toMatchObject({ owner: 'all', owners_shown: false });
    expect(t.deals.cards.mock.calls[0]?.[0].mode).toBe('all');
  });

  it('can_move needs pipeline.move; reading needs only pipeline.read and contacts.read', async () => {
    t.keys.set(USERS.sales.id, ['pipeline.read', 'contacts.read']);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline/custom', token: 'sales' });
    expect([res.statusCode, res.json().can_move]).toEqual([200, false]);
    const move = DEAL_ROUTES[6];
    expect((await t.call({ ...move, token: 'sales' })).statusCode).toBe(403);
    expect(t.deals.move).not.toHaveBeenCalled();
  });
});
