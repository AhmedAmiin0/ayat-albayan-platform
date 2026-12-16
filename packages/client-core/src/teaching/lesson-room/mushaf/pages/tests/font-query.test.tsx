// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { MushafFontPort } from '../mushaf-files.port';
import { mushafKeys } from '../mushaf.keys';
import { useMushafFont } from '../use-mushaf-font';

function wrap() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  return { client, wrapper };
}

describe('useMushafFont', () => {
  it('is ready once the font is loaded, and is kept under the set key', async () => {
    const { client, wrapper } = wrap();
    const port: MushafFontPort = { load: vi.fn(async () => undefined) };
    const { result } = renderHook(() => useMushafFont(port), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(mushafKeys.font())).toBe(true);
  });

  it('reports a failed load', async () => {
    const { wrapper } = wrap();
    const port: MushafFontPort = { load: vi.fn(async () => Promise.reject(new Error('offline'))) };
    const { result } = renderHook(() => useMushafFont(port), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
