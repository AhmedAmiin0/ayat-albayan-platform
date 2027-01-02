import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PipelineSearch } from '@/features/sales/pipeline/api';
import { answerDealBoard, answerDealPage } from '@/features/sales/pipeline/testing/deal-api';
import { useDealAdding } from '@/features/sales/pipeline/PipelinePage/DealPipeline/use-deal-adding';
import { useDealPipeline } from '@/features/sales/pipeline/PipelinePage/DealPipeline/use-deal-pipeline';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
beforeEach(() => mockApi.reset());

const card = aDealCard().build();
const board = aDealBoard().withCards([card]).build();
const second = board.stages[1]?.id ?? '';

async function draw(search: PipelineSearch = {}) {
  answerDealBoard(mockApi, board);
  answerDealPage(mockApi, { stage: card.stage_id, items: [card] });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const onSearch = vi.fn<(next: PipelineSearch) => void>();
  const props = { base: 'admin' as const, search, onSearch, onSourceChanged: vi.fn() };
  const { result } = renderHook(() => useDealPipeline(props), { wrapper });
  await waitFor(() => expect(result.current.data).toBeDefined());
  return { hook: result, went: () => onSearch.mock.lastCall?.[0] };
}

describe('the deal page keeps its place in the address', () => {
  it('another owner, pipeline, stage or tab; another pipeline forgets the stage', async () => {
    const { hook, went } = await draw({ stage: second });
    hook.current.head.onOwner('mine');
    expect(went()).toMatchObject({ owner: 'mine', stage: second });
    hook.current.head.onPipeline('p2');
    expect(went()).toMatchObject({ pipeline: 'p2', stage: undefined });
    hook.current.body.onShowStage(card.stage_id);
    expect(went()).toMatchObject({ tab: 'list', stage: card.stage_id });
    hook.current.body.onShowAllOwners();
    expect(went()?.owner).toBeUndefined();
    hook.current.setTab('list');
    expect(went()?.tab).toBe('list');
  });

  it('the list walks forward by its cursor and back again', async () => {
    const { hook, went } = await draw({ tab: 'list', after: ['c1'] });
    hook.current.list.onNext('c2');
    expect(went()?.after).toEqual(['c1', 'c2']);
    hook.current.list.onPrev();
    expect(went()?.after ?? []).toEqual([]);
    hook.current.list.onStage(second);
    expect(went()).toMatchObject({ stage: second, after: undefined });
  });

  it('a new deal opens on no stage, and closes', async () => {
    const { hook } = await draw();
    act(() => hook.current.head.onNew());
    expect(hook.current.adding?.stage).toBeNull();
    act(() => hook.current.closeAdding());
    expect(hook.current.adding).toBeNull();
  });
});

describe('the new deal dialog and a late answer', () => {
  it('an answer closes only its own opening; a failure is said once its dialog is gone', () => {
    const say = vi.fn();
    const { result } = renderHook(() => useDealAdding(say));
    act(() => result.current.open('s1'));
    const old = result.current.adding?.n ?? 0;
    act(() => result.current.failed(old, 'refused'));
    expect(say).not.toHaveBeenCalled();
    act(() => result.current.close());
    act(() => result.current.failed(old, 'refused'));
    expect(say).toHaveBeenLastCalledWith({ message: 'refused', tone: 'error', stage: null });
    act(() => result.current.open('s2'));
    act(() => result.current.saved(old, 'صفقة'));
    expect(result.current.adding?.stage).toBe('s2');
    act(() => result.current.saved(result.current.adding?.n ?? 0, 'صفقة'));
    expect(result.current.adding).toBeNull();
    expect(say).toHaveBeenLastCalledWith(expect.objectContaining({ tone: 'info' }));
  });
});
