import { crmDealRoutes as deals, crmPipelinesRoutes as pipelines } from '@ab/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { crmDealCalls, crmPipelinesCalls } from '../crm-deal-api';
import { crmDealListQuery, crmPipelinesQuery } from '../crm-deal.query-options';

const call = vi.fn();
const last = () => call.mock.lastCall?.[0];
beforeEach(() => call.mockReset());

describe('the deal calls name their route', () => {
  const calls = crmDealCalls(call);

  it('the board sends only the filters that are set', async () => {
    await calls.board({ pipeline: undefined, owner: 'mine' });
    expect(last()).toEqual({ route: deals.board, query: { owner: 'mine' } });
  });

  it('the other reads', async () => {
    const query = { pipeline: 'p', stage: 's', owner: undefined, limit: 25, cursor: undefined };
    await calls.cards(query);
    expect(last()).toEqual({ route: deals.cards, query });
    await calls.ofChat('c');
    expect(last()).toEqual({ route: deals.ofChat, query: { conversation: 'c' } });
    await calls.contacts('سا');
    expect(last()).toEqual({ route: deals.contacts, query: { q: 'سا' } });
    await crmPipelinesQuery(calls).queryFn();
    expect(last()).toEqual({ route: pipelines.list });
  });

  it('the writes', async () => {
    const body = { pipeline_id: 'p', stage_id: 's', contact_id: 'c', title: 'صفقة' };
    await calls.create(body);
    expect(last()).toEqual({ route: deals.create, body });
    await calls.update({ id: 'd', body: { title: 'صفقة' } });
    expect(last()).toEqual({ route: deals.update, params: { id: 'd' }, body: { title: 'صفقة' } });
    await calls.move({ id: 'd', body: { from: 's', to: 's2' } });
    const move = { from: 's', to: 's2' };
    expect(last()).toEqual({ route: deals.move, params: { id: 'd' }, body: move });
  });
});

it('managing pipelines and stages, and the stage source', async () => {
  const calls = crmPipelinesCalls(call);
  const body = { name: 'مسار' };
  await calls.create(body);
  expect(last()).toEqual({ route: pipelines.create, body });
  for (const key of ['update', 'createStage', 'updateStage'] as const) {
    await calls[key]({ id: 'x', body });
    expect(last()).toEqual({ route: pipelines[key], params: { id: 'x' }, body });
  }
  await calls.source({ source: 'custom' });
  expect(last()).toEqual({ route: pipelines.source, body: { source: 'custom' } });
});

it('the phone list of deals stops at the last page', () => {
  const ask = { pipeline: 'p', stage: 's', owner: undefined, limit: 25 };
  const list = crmDealListQuery({ cards: vi.fn() }, ask);
  const page = { stage: 's', count: 0, items: [], server_now: '' };
  expect(list.getNextPageParam({ ...page, next_cursor: 'c2' })).toBe('c2');
  expect(list.getNextPageParam({ ...page, next_cursor: null })).toBeUndefined();
});
