import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { useVideoSwitch } from '@/features/teaching/classroom/video-switch';

const api = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => api.call(request),
}));

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useVideoSwitch(), { wrapper });
}

afterEach(() => api.reset());

describe('useVideoSwitch', () => {
  it('is off until the public settings say otherwise', async () => {
    api.answer('GET', '/settings/public', { classroom_video_enabled: true });
    const { result } = setup();
    expect(result.current.enabled).toBe(false);
    await waitFor(() => expect(result.current.enabled).toBe(true));
  });
});
