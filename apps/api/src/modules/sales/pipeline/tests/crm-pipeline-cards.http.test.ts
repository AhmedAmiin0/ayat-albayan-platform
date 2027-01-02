import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aCardRow, LEAD } from './pipeline-card-row.builder';

// docs/77-crm-pipeline-plan «Counts and paging»: one stage by pages, and what its cards say.

const SECOND = 'e1000000-0000-4000-8000-000000000002';
const URL = '/crm/pipeline/cards?stage=no_reply&owner=all&limit=1';
const SALMA = { id: USERS.sales.id, full_name: 'سلمى' };

describe('GET /crm/pipeline/cards', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    fresh(t, { pipeline: true, inbox: true });
    t.keys.set(USERS.admin.id, ['pipeline.read', 'pipeline.move']);
  });

  const row = aCardRow().inStage('no_reply').counted(2);
  const get = async (url = URL) => {
    const res = await t.call({ method: 'GET', url, token: 'admin' });
    expect(res.statusCode).toBe(200);
    return res.json();
  };

  it('one card more than asked means a next page, and its cursor leads there', async () => {
    t.repo.cards.mockResolvedValueOnce([row.build(), row.withId(SECOND).build()]);
    const page = await get();
    expect(page).toMatchObject({ stage: 'no_reply', count: 2 });
    expect(page.items.map((c: { lead_id: string }) => c.lead_id)).toEqual([LEAD]);
    t.repo.cards.mockResolvedValueOnce([row.withId(SECOND).build()]);
    const next = await get(`${URL}&cursor=${encodeURIComponent(page.next_cursor)}`);
    expect(next.next_cursor).toBeNull();
    const after = { at: row.build().last_at, id: LEAD };
    expect(t.repo.cards).toHaveBeenLastCalledWith(expect.objectContaining({ after }));
  });

  it('a stage without leads is an empty last page', async () => {
    expect(await get()).toMatchObject({ count: 0, items: [], next_cursor: null });
  });

  it('a card names its owner, and keeps one whose name cannot be read', async () => {
    t.repo.cards.mockResolvedValue([row.ownedBy(SALMA.id).build()]);
    t.repo.names.mockResolvedValueOnce([SALMA]);
    expect((await get()).items[0].owner).toEqual({ id: SALMA.id, name: 'سلمى' });
    expect((await get()).items[0].owner).toEqual({ id: SALMA.id, name: '' });
  });

  it('a silent lead says when it is followed up; none left, or no timing, says no time', async () => {
    t.repo.cards.mockResolvedValue([row.build()]);
    expect((await get()).items[0].follow_up).toEqual({ at: null, paused: false });
    t.timing.read.mockResolvedValue({ hours: [24], slots_from_hours: 12, slots_to_days: 7 });
    const at = '2026-12-31T07:00:00.000Z';
    expect((await get()).items[0].follow_up).toEqual({ at, paused: false });
  });

  it('a subscribed lead shows no trial; who may not move is offered no stage', async () => {
    t.keys.set(USERS.admin.id, ['pipeline.read']);
    t.repo.cards.mockResolvedValue([aCardRow().inStage('converted').subscribed().build()]);
    const { items } = await get('/crm/pipeline/cards?stage=converted&owner=all&limit=1');
    expect(items[0]).toMatchObject({ trial: null, subscribed: true, moves: [], follow_up: null });
  });

  it('the board offers the viewer first among the owners', async () => {
    const me = { id: USERS.admin.id, full_name: 'أنا' };
    t.repo.staff.mockResolvedValue([SALMA, me]);
    const board = await get('/crm/pipeline?owner=all');
    expect(board.owners.map((p: { id: string }) => p.id)).toEqual([me.id, SALMA.id]);
  });
});
