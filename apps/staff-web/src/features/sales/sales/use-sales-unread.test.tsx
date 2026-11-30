import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { unreadTitle, useSalesUnread } from './use-sales-unread';
import { pathKey } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const total = (n: number) => mockApi.onRead(() => ({ items: [], total: n, page: 1, pageSize: 1 }));

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  document.title = t.app.name;
});
afterEach(() => mockApi.reset('read'));

describe('useSalesUnread (W8)', () => {
  it('returns the unread total and puts it in the tab title; back to the base title at 0', async () => {
    total(3);
    const { result } = renderHook(() => useSalesUnread(() => true), { wrapper });
    await waitFor(() => expect(result.current).toBe(3));
    expect(mockApi.reads().map((r): [string] => [r.path])[0]?.[0]).toBe(
      '/threads?unread=true&page=1&pageSize=1',
    );
    expect(document.title).toBe(`(3) ${t.app.name}`);
    total(0);
    await act(() => client.invalidateQueries({ queryKey: pathKey('/threads') }));
    await waitFor(() => expect(result.current).toBe(0));
    expect(document.title).toBe(t.app.name);
  });

  it('without inbox.read: no request, 0, the base title', async () => {
    total(5);
    const { result } = renderHook(() => useSalesUnread((p) => p !== 'inbox.read'), { wrapper });
    await act(() => Promise.resolve());
    expect(mockApi.reads()).toHaveLength(0);
    expect(result.current).toBe(0);
    expect(document.title).toBe(t.app.name);
  });

  it('inbox.read lost mid-session: the cached count leaves the title at once', async () => {
    total(4);
    let reads = true;
    const { result, rerender } = renderHook(
      () => useSalesUnread((p) => p !== 'inbox.read' || reads),
      { wrapper },
    );
    await waitFor(() => expect(result.current).toBe(4));
    expect(document.title).toBe(`(4) ${t.app.name}`);
    reads = false;
    rerender();
    expect(result.current).toBe(0);
    expect(document.title).toBe(t.app.name);
  });

  it('restores the base title on unmount', async () => {
    total(2);
    const { result, unmount } = renderHook(() => useSalesUnread(() => true), { wrapper });
    await waitFor(() => expect(result.current).toBe(2));
    unmount();
    expect(document.title).toBe(t.app.name);
  });
});

describe('unreadTitle', () => {
  it('the count before the academy name while there is something unread', () => {
    expect(unreadTitle(12)).toBe(`(12) ${t.app.name}`);
    expect(unreadTitle(0)).toBe(t.app.name);
  });
});
