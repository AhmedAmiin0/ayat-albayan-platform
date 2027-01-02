// @vitest-environment jsdom
import { AUTOSAVE_MS } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDraftSave } from './use-draft-save';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const wait = () => act(() => vi.advanceTimersByTimeAsync(AUTOSAVE_MS + 10));

function form(save: (body: string) => Promise<string>) {
  const client = new QueryClient();
  return renderHook((body: string) => useDraftSave({ id: 'r-1', body, enabled: true, save }), {
    initialProps: 'a',
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

describe('useDraftSave: what the server does not have', () => {
  it('a text is changed until its save is answered', async () => {
    const { result, rerender } = form((body) => Promise.resolve(body));
    expect(result.current).toMatchObject({ changed: false, failed: false });
    rerender('ab');
    expect(result.current).toMatchObject({ changed: true, failed: false });
    await wait();
    expect(result.current).toMatchObject({ changed: false, failed: false });
  });

  it('a failed save stays failed until a later one succeeds', async () => {
    const save = vi.fn<(body: string) => Promise<string>>();
    save.mockRejectedValueOnce(new Error('x')).mockImplementation((body) => Promise.resolve(body));
    const { result, rerender } = form(save);
    rerender('ab');
    await wait();
    expect(result.current).toMatchObject({ changed: true, failed: true });
    rerender('abc');
    expect(result.current).toMatchObject({ changed: true, failed: true });
    await wait();
    expect(result.current).toMatchObject({ changed: false, failed: false });
  });
});
