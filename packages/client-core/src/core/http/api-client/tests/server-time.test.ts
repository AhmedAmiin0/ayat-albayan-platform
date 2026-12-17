import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, deviceNowMs, serverNow } from '../../../..';
import { serverClock } from '../../../clock/server-clock.store';

const fetchMock = vi.fn<typeof fetch>();
const DEVICE = Date.parse('2026-10-03T10:00:00.000Z');

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(DEVICE);
});
afterEach(() => {
  serverClock.setState({ offsetMs: 0 });
  fetchMock.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const client = createApiClient({
  baseUrl: () => 'http://api.test',
  accessToken: async () => null,
  clientTag: () => 'web/dev',
});
const answer = (status: number, date?: string) =>
  fetchMock.mockResolvedValue(
    new Response('{}', { status, headers: date === undefined ? {} : { Date: date } }),
  );

describe('server time from the answers (docs/57 R16)', () => {
  it('a skewed device reads «now» as the server time an answer carried', async () => {
    answer(200, 'Sat, 03 Oct 2026 12:30:00 GMT');
    await client.request({ path: '/booking/slots' });
    expect(serverNow(deviceNowMs()).toISOString()).toBe('2026-10-03T12:30:00.000Z');
  });

  it('learns from a refusal too', async () => {
    answer(409, 'Sat, 03 Oct 2026 08:00:00 GMT');
    await expect(client.request({ path: '/booking', method: 'POST' })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(serverNow(deviceNowMs()).toISOString()).toBe('2026-10-03T08:00:00.000Z');
  });

  it('keeps the device time when no Date header can be read (a cross-origin answer)', async () => {
    answer(200);
    await client.request({ path: '/me' });
    expect(serverNow(deviceNowMs()).toISOString()).toBe('2026-10-03T10:00:00.000Z');
  });
});
