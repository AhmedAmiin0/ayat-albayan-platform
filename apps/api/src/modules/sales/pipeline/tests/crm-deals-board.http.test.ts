import { dealBoardSchema, dealCardSchema, dealCardsPageSchema } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { aDealRow, aPipelineList, PIPE, PIPE2, STAGE, STAGE2 } from './deal-row.builder';

// docs/77-crm-pipeline-plan «Counts and paging» on custom pipelines: the requested pipeline when
// usable, else the first usable one; each stage's count and first 10 deals from one read; a stage
// pages by keyset (limit + 1 rows); every answer carries server_now.

const LIST = aPipelineList().pipeline(PIPE, [STAGE, STAGE2]).pipeline(PIPE2, []).build();
const OTHER = 'd2000000-0000-4000-8000-000000000009';

describe('GET /crm/pipeline/custom and its cards', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true, source: 'custom' });
    t.pipelines.list.mockResolvedValue(LIST);
  });

  it('builds the first usable pipeline with its stages, counts, cards and owners', async () => {
    t.deals.cards.mockResolvedValue([aDealRow().ownedBy(USERS.sales.id).counted(14).build()]);
    t.repo.names.mockResolvedValue([{ id: USERS.sales.id, full_name: 'سلمى' }]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline/custom' });
    const board = dealBoardSchema.parse(res.json());
    expect(board.pipeline.id).toBe(PIPE);
    expect(board.pipelines.map((p) => p.id)).toEqual([PIPE]);
    expect(board.stages.map((s) => [s.id, s.count, s.cards.length])).toEqual([
      [STAGE, 14, 1],
      [STAGE2, 0, 0],
    ]);
    expect(board.stages[0]?.cards[0]?.owner).toEqual({ id: USERS.sales.id, name: 'سلمى' });
    expect(t.deals.cards.mock.calls[0]?.[0]).toMatchObject({
      ...{ viewer: USERS.admin.id, pipeline: PIPE, stage: null, limit: 10, deal: null },
    });
    expect(Date.parse(board.server_now)).not.toBeNaN();
  });

  it('a card on the wire holds exactly the keys of the contract, a hidden title null', async () => {
    t.deals.cards.mockResolvedValue([aDealRow().titled(null).build()]);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline/custom' });
    const card = res.json().stages[0].cards[0];
    expect(Object.keys(card).sort()).toEqual(Object.keys(dealCardSchema.shape).sort());
    expect(card.title).toBeNull();
  });

  it('picks the requested pipeline when usable and ignores an unusable or unknown one', async () => {
    const two = aPipelineList().pipeline(PIPE, [STAGE]).pipeline(PIPE2, [OTHER]).build();
    t.pipelines.list.mockResolvedValue(two);
    const asked = await t.call({ method: 'GET', url: `/crm/pipeline/custom?pipeline=${PIPE2}` });
    expect(asked.json().pipeline.id).toBe(PIPE2);
    t.pipelines.list.mockResolvedValue(LIST);
    const empty = await t.call({ method: 'GET', url: `/crm/pipeline/custom?pipeline=${PIPE2}` });
    expect(empty.json().pipeline.id).toBe(PIPE);
  });

  it('answers 409 pipeline_missing while no pipeline is usable', async () => {
    t.pipelines.list.mockResolvedValue(aPipelineList().pipeline(PIPE, []).build());
    const res = await t.call({ method: 'GET', url: '/crm/pipeline/custom' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'pipeline_missing']);
  });

  it('pages a stage by keyset with server_now and the count of the same read', async () => {
    const rows = [1, 2, 3].map((n) =>
      aDealRow()
        .withId(`d3000000-0000-4000-8000-00000000000${n}`)
        .lastAt(`2026-12-30T0${n}:00:00.000Z`)
        .counted(7)
        .build(),
    );
    t.deals.cards.mockResolvedValue(rows);
    const url = `/crm/pipeline/custom/cards?pipeline=${PIPE}&stage=${STAGE}&limit=2`;
    const page = dealCardsPageSchema.parse((await t.call({ method: 'GET', url })).json());
    expect([page.stage, page.count, page.items.length]).toEqual([STAGE, 7, 2]);
    expect(page.next_cursor).not.toBeNull();
    const next = `${url}&cursor=${page.next_cursor ?? ''}`;
    await t.call({ method: 'GET', url: next });
    expect(t.deals.cards.mock.calls[1]?.[0]).toMatchObject({
      ...{ pipeline: PIPE, stage: STAGE, limit: 2 },
      after: { at: '2026-12-30T02:00:00.000Z', id: 'd3000000-0000-4000-8000-000000000002' },
    });
  });

  it('ends the list with next_cursor null and refuses a cursor it did not write', async () => {
    t.deals.cards.mockResolvedValue([aDealRow().build()]);
    const url = `/crm/pipeline/custom/cards?pipeline=${PIPE}&stage=${STAGE}`;
    const page = dealCardsPageSchema.parse((await t.call({ method: 'GET', url })).json());
    expect(page.next_cursor).toBeNull();
    const bad = await t.call({ method: 'GET', url: `${url}&cursor=bm9wZQ` });
    expect([bad.statusCode, bad.json().code]).toEqual([400, 'invalid_cursor']);
  });
});
