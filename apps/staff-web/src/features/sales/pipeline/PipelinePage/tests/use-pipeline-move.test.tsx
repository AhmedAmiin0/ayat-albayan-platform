import { crmPipelineKeys } from '@ab/client-core';
import type { PipelineMove } from '@ab/shared';
import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { aBoard, movesOf, NOW } from '@/features/sales/pipeline/testing/pipeline-api';
import { usePipelineMove } from '@/features/sales/pipeline/PipelinePage/use-pipeline-move';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));

const refused: Partial<PipelineMove> = { kind: 'refused', reason: 'not_from_here' };
const card = aPipelineCard()
  .withMoves(movesOf('new', { trial_done: refused }))
  .build();
const board = aBoard([card]);

function draw() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const ask = { now: new Date(NOW), onScreen: () => [card] };
  const { result } = renderHook(() => usePipelineMove(ask), { wrapper });
  return { client, hook: result };
}

beforeEach(() => {
  mockApi.reset();
  navigate.mockClear();
});

describe('a drop on a stage', () => {
  it('its own stage or an unknown card does nothing; a closed one opens the dialog there', () => {
    const { hook } = draw();
    act(() => hook.current.drop(board, { to: 'new', id: card.lead_id }));
    act(() => hook.current.drop(board, { to: 'lost', id: 'nobody' }));
    expect(hook.current.moving).toBeNull();
    act(() => hook.current.drop(board, { to: 'trial_done', id: card.lead_id }));
    expect(hook.current.moving).toEqual({ card, focusStage: 'trial_done' });
    expect(mockApi.writes()).toEqual([]);
  });

  it('a failed drop is said in a toast that can be closed', async () => {
    const { hook } = draw();
    mockApi.onWrite(() => Promise.reject(new ApiError(500, null)));
    act(() => hook.current.drop(board, { to: 'lost', id: card.lead_id }));
    const { failed } = t.crm.pipeline.errors;
    await waitFor(() => expect(hook.current.toast?.message).toBe(failed));
    act(() => hook.current.dismissToast());
    expect(hook.current.toast).toBeNull();
  });
});

describe('an action of a card', () => {
  it('the wizard and the chat are opened, and the dialog closes', () => {
    const { hook } = draw();
    act(() => hook.current.open(card));
    const search = { leadId: card.lead_id, phone: '+966500000001', name: 'x', pkg: undefined };
    act(() => hook.current.act({ kind: 'wizard', to: '/admin/book', search }));
    expect(navigate).toHaveBeenLastCalledWith({ to: '/admin/book', search });
    expect(hook.current.moving).toBeNull();
    const link = { to: '/sales/inbox', search: { phone: '+966500000001', page: 1 } } as const;
    act(() => hook.current.act({ kind: 'chat', link }));
    expect(navigate).toHaveBeenLastCalledWith(link);
  });

  it('registering keeps the card, and closing it reads the pipeline again', () => {
    const { client, hook } = draw();
    const key = crmPipelineKeys.board('all');
    client.setQueryData(key, board);
    act(() => hook.current.open(card));
    act(() => hook.current.act({ kind: 'register' }));
    expect(hook.current.registering).toEqual(card);
    act(() => hook.current.closeRegister());
    expect(hook.current.registering).toBeNull();
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it('without an open card there is nothing to move and nobody to register', () => {
    const { hook } = draw();
    act(() => hook.current.moveTo('lost', true));
    act(() => hook.current.act({ kind: 'register' }));
    expect(hook.current.registering).toBeNull();
    expect(mockApi.writes()).toEqual([]);
  });
});
