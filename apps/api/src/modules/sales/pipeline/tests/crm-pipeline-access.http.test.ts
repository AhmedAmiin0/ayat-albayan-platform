import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, switches, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «Who sees and moves»: pipeline.read and an admin or sales base role;
// a teacher or assistant is refused whatever their keys say; pipeline.move to move. The owner
// filter opens on «عملائي» for sales and «الكل» for the admin, and is gone while nobody can assign.

const MOVE = { method: 'POST', url: `/crm/pipeline/leads/${LEAD}/move` } as const;

describe('who reads and moves the pipeline', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true });
  });

  it('refuses the teacher by key and an assistant role holding the keys by base role', async () => {
    expect(
      (await t.call({ method: 'GET', url: '/crm/pipeline', token: 'teacher' })).statusCode,
    ).toBe(403);
    t.keys.set(USERS.assistant.id, ['pipeline.read', 'pipeline.move', 'inbox.read']);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline', token: 'assistant' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'pipeline_forbidden']);
    expect(t.repo.cards).not.toHaveBeenCalled();
  });

  it('refuses a sales role without pipeline.read, and a move without pipeline.move', async () => {
    t.keys.set(USERS.sales.id, ['inbox.read']);
    expect((await t.call({ method: 'GET', url: '/crm/pipeline', token: 'sales' })).statusCode).toBe(
      403,
    );
    t.keys.set(USERS.sales.id, ['pipeline.read', 'inbox.read']);
    const res = await t.call({ ...MOVE, token: 'sales', body: { from: 'new', to: 'contacted' } });
    expect(res.statusCode).toBe(403);
    expect(t.repo.move).not.toHaveBeenCalled();
  });

  it('opens on mine for sales and all for the admin', async () => {
    await t.call({ method: 'GET', url: '/crm/pipeline', token: 'sales' });
    await t.call({ method: 'GET', url: '/crm/pipeline' });
    const modes = t.repo.cards.mock.calls.map(([ask]) => [ask.viewer, ask.mode]);
    expect(modes).toEqual([
      [USERS.sales.id, 'mine'],
      [USERS.admin.id, 'all'],
    ]);
  });

  it('shows everyone all and no filter while inbox and contacts are both off', async () => {
    switches(t, { pipeline: true });
    const res = await t.call({ method: 'GET', url: '/crm/pipeline?owner=mine', token: 'sales' });
    expect(res.json()).toMatchObject({ owner: 'all', owners_shown: false });
    expect(t.repo.cards.mock.calls[0]?.[0].mode).toBe('all');
  });

  it('filters by a person, and lists the owner choices with the viewer first', async () => {
    t.repo.staff.mockResolvedValue([
      { id: USERS.admin.id, full_name: 'المدير' },
      { id: USERS.sales.id, full_name: 'سلمى' },
    ]);
    const url = `/crm/pipeline?owner=${USERS.sales2.id}`;
    const res = await t.call({ method: 'GET', url, token: 'sales' });
    expect(t.repo.cards.mock.calls[0]?.[0]).toMatchObject({
      mode: 'person',
      owner: USERS.sales2.id,
    });
    expect(res.json().owners.map((p: { id: string }) => p.id)).toEqual([
      USERS.sales.id,
      USERS.admin.id,
    ]);
  });

  it('carries no moves for a viewer without pipeline.move', async () => {
    t.keys.set(USERS.sales.id, ['pipeline.read', 'inbox.read']);
    t.repo.cards.mockResolvedValue([aCardRow().build()]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline', token: 'sales' });
    expect(res.json()).toMatchObject({ can_move: false });
    expect(res.json().stages[0].cards[0].moves).toEqual([]);
  });
});
