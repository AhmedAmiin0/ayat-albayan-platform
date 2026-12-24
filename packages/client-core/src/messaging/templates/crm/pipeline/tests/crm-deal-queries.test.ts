import { describe, expect, it, vi } from 'vitest';
import { crmPipelineKeys as keys } from '../crm-pipeline.keys';
import {
  crmDealBoardQuery,
  crmDealContactsQuery,
  crmDealListQuery,
  crmDealMoveMutation,
  crmDealPageQuery,
  crmDealsOfChatQuery,
  crmDealWriteMutation,
  crmPipelinesQuery,
  crmPipelinesWriteMutation,
} from '../crm-deal.query-options';

const calls = {
  board: vi.fn(),
  cards: vi.fn(),
  ofChat: vi.fn(),
  contacts: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  move: vi.fn(),
  pipelines: vi.fn(),
};
const P = 'd1000000-0000-4000-8000-000000000001';
const S = 'd2000000-0000-4000-8000-000000000001';

describe('the deal reads (docs/77-crm-pipeline-plan Task 9)', () => {
  it('ask the board with its pipeline and owner, a page with its cursor, the list by pages', async () => {
    await crmDealBoardQuery(calls, { pipeline: P, owner: 'mine' }).queryFn();
    expect(calls.board).toHaveBeenCalledWith({ pipeline: P, owner: 'mine' });
    const ask = { pipeline: P, stage: S, owner: undefined, limit: 25 };
    const page = crmDealPageQuery(calls, { ...ask, cursor: 'c1' });
    expect(page.queryKey).toEqual(keys.dealPage({ ...ask, cursor: 'c1' }));
    await page.queryFn();
    expect(calls.cards).toHaveBeenLastCalledWith({ ...ask, cursor: 'c1' });
    await crmDealListQuery(calls, ask).queryFn({ pageParam: 'c2' });
    expect(calls.cards).toHaveBeenLastCalledWith({ ...ask, cursor: 'c2' });
  });

  it("read a chat's deals, the dialog contacts and the pipelines under the pipeline root", async () => {
    await crmDealsOfChatQuery(calls, 'c').queryFn();
    expect(calls.ofChat).toHaveBeenCalledWith('c');
    await crmDealContactsQuery(calls, 'سا').queryFn();
    expect(calls.contacts).toHaveBeenCalledWith('سا');
    expect(crmPipelinesQuery(calls).queryKey).toEqual(keys.pipelines());
    expect(crmDealContactsQuery(calls, '').queryKey.slice(0, 3)).toEqual(keys.deals());
  });

  it('a deal write makes the deal reads stale; a pipeline write every pipeline read', () => {
    const move = { id: 'x', body: { from: S, to: S } };
    expect(crmDealMoveMutation(calls).staleKeys(move)).toEqual([keys.deals()]);
    const made = { pipeline_id: P, stage_id: S, contact_id: P, title: 'صفقة' };
    expect(crmDealWriteMutation(calls).staleKeys(made)).toEqual([keys.deals()]);
    expect(crmPipelinesWriteMutation(vi.fn()).staleKeys({})).toEqual([keys.all()]);
  });
});
