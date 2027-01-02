import { crmPipelineRoutes as routes } from '@ab/shared';
import { expect, it, vi } from 'vitest';
import { crmPipelineCalls } from '../crm-pipeline-api';
import { crmPipelineListQuery } from '../crm-pipeline.query-options';

it('the pipeline calls name their route; a board without an owner sends none', async () => {
  const call = vi.fn();
  const calls = crmPipelineCalls(call);
  await calls.board(undefined);
  expect(call).toHaveBeenLastCalledWith({ route: routes.board, query: {} });
  await calls.board('mine');
  expect(call).toHaveBeenLastCalledWith({ route: routes.board, query: { owner: 'mine' } });
  const query = { stage: 'lost' as const, owner: undefined, limit: 25, cursor: undefined };
  await calls.cards(query);
  expect(call).toHaveBeenLastCalledWith({ route: routes.cards, query });
  const body = { from: 'new' as const, to: 'lost' as const, confirmed: true };
  await calls.move({ id: 'l1', body });
  expect(call).toHaveBeenLastCalledWith({ route: routes.move, params: { id: 'l1' }, body });
});

it('the phone list goes on while a page names the next, and stops at the last', () => {
  const calls = { cards: vi.fn() };
  const list = crmPipelineListQuery(calls, { stage: 'lost', owner: undefined, limit: 25 });
  const page = { stage: 'lost' as const, count: 0, items: [], server_now: '' };
  expect(list.getNextPageParam({ ...page, next_cursor: 'c2' })).toBe('c2');
  expect(list.getNextPageParam({ ...page, next_cursor: null })).toBeUndefined();
});
