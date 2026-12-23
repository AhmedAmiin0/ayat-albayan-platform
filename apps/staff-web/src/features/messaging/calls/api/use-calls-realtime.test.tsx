import { callsLive } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { useCallsRealtime } from './use-calls-realtime';

type Status = (s: string) => void;
const rt = vi.hoisted(() => {
  const state = { status: undefined as Status | undefined };
  const channel = {
    on: () => channel,
    subscribe: (cb: Status) => ((state.status = cb), channel),
  };
  const supabase = { channel: () => channel, removeChannel: vi.fn(async () => undefined) };
  return { state, supabase };
});
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: rt.supabase }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

it('slows the calls polls only while the wa_calls channel is SUBSCRIBED', () => {
  const hook = renderHook(() => useCallsRealtime(true), { wrapper });
  expect(callsLive.getState().subscribed).toBe(false);
  act(() => rt.state.status?.('SUBSCRIBED'));
  expect(callsLive.getState().subscribed).toBe(true);
  act(() => rt.state.status?.('TIMED_OUT'));
  expect(callsLive.getState().subscribed).toBe(false);
  act(() => rt.state.status?.('SUBSCRIBED'));
  hook.unmount();
  expect(callsLive.getState().subscribed).toBe(false);
});
