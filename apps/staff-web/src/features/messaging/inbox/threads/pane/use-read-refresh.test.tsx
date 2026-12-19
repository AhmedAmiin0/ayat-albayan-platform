import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { useReadRefresh } from './use-read-refresh';

const PHONE = '+966500000001';

describe('useReadRefresh (H2)', () => {
  it('once the chat has loaded, the lists go stale but the open chat itself does not', () => {
    const client = new QueryClient();
    client.setQueryData(threadKeys.list(''), { items: [] });
    client.setQueryData(threadKeys.detail(PHONE), { pages: [] });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const stale = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated;
    const { rerender } = renderHook(({ loaded }) => useReadRefresh(loaded, PHONE), {
      wrapper,
      initialProps: { loaded: false },
    });
    expect(stale(threadKeys.list(''))).toBe(false);
    rerender({ loaded: true });
    expect(stale(threadKeys.list(''))).toBe(true);
    expect(stale(threadKeys.detail(PHONE))).toBe(false);
  });
});
