import { parseResponse, deviceNowMs, learnServerTime } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayAround, t } from '@ab/web-kit';
import { AdminSessions } from '@/features/teaching/classroom/sessions/AdminSessions/AdminSessions';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// Two days apart, so the day differs in every zone the viewer may be in.
const DEVICE = new Date('2026-10-03T12:00:00.000Z');
const SERVER = new Date('2026-10-05T12:00:00.000Z');

async function lessonsFrom(): Promise<string | null> {
  mockApi.onRead(async () => []);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminSessions />
    </QueryClientProvider>,
  );
  await screen.findByText(t.classroom.admin.empty);
  const path = mockApi.reads().find((r) => r.path.startsWith('/lessons?'))?.path ?? '';
  return new URLSearchParams(path.split('?')[1]).get('from');
}

describe('AdminSessions opens on the server day (docs/57 R16)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(DEVICE);
  });
  afterEach(() => {
    learnServerTime(DEVICE.toUTCString(), deviceNowMs());
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('a device clock two days behind still reads the server day', async () => {
    learnServerTime(SERVER.toUTCString(), deviceNowMs());
    expect(await lessonsFrom()).toBe(dayAround(SERVER, 0).from);
  });

  it('with no skew it reads the device day', async () => {
    expect(await lessonsFrom()).toBe(dayAround(DEVICE, 0).from);
  });
});
