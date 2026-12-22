import { describe, expect, it, vi } from 'vitest';
import { crmPipelineKeys as keys } from '../crm-pipeline.keys';
import {
  crmPipelineBoardQuery,
  crmPipelineListQuery,
  crmPipelineMoveMutation,
  crmPipelinePageQuery,
} from '../crm-pipeline.query-options';

const calls = { board: vi.fn(), cards: vi.fn(), move: vi.fn() };

describe('the pipeline reads', () => {
  it('keep every key under one root, the owner and stage in it', () => {
    expect(keys.board('mine')).toEqual(['crm', 'pipeline', 'board', 'mine']);
    expect(keys.board(undefined)).toEqual(['crm', 'pipeline', 'board', null]);
    expect(keys.stage('lost', 'all').slice(0, 2)).toEqual(keys.all());
  });

  it('ask the board with its owner, a web page with its cursor, the phone list by pages', async () => {
    await crmPipelineBoardQuery(calls, 'none').queryFn();
    expect(calls.board).toHaveBeenCalledWith('none');
    const ask = { stage: 'lost' as const, owner: undefined, limit: 25 };
    const page = crmPipelinePageQuery(calls, { ...ask, cursor: 'c1' });
    expect(page.queryKey).toEqual([...keys.stage('lost', undefined), 'c1']);
    await page.queryFn();
    expect(calls.cards).toHaveBeenLastCalledWith({ ...ask, cursor: 'c1' });
    const list = crmPipelineListQuery(calls, ask);
    await list.queryFn({ pageParam: 'c2' });
    expect(calls.cards).toHaveBeenLastCalledWith({ ...ask, cursor: 'c2' });
  });

  it('a move makes every pipeline read stale', () => {
    const body = { from: 'new' as const, to: 'lost' as const, confirmed: true };
    expect(crmPipelineMoveMutation(calls).staleKeys({ id: 'x', body })).toEqual([keys.all()]);
  });
});
