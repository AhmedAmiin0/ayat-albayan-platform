import type { ThreadView } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecentInbox } from './RecentInbox';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const AT = new Date(2026, 9, 19, 23, 0).toISOString();
const thread = (n: number): ThreadView => ({
  phone_e164: `+96650000000${n}`,
  display_name: `ولي أمر ${n}`,
  unread_count: 0,
  last_message_at: AT,
  last_direction: 'inbound',
  last_body: 'سلام',
  last_message_id: `d0000000-0000-4000-8000-00000000000${n}`,
  last_template_key: null,
  last_status: 'delivered',
  last_media_mime: null,
  last_inbound_at: null,
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  guardian_id: null,
  guardian_name: null,
  guardian_tz: null,
  teacher_id: null,
  teacher_name: null,
  session_open: false,
  subscribed: false,
});

// useNow's minute timers (the list query polls on its own interval too).
const minuteTimers = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.filter((c) => c[1] === 60_000).length;

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date(2026, 9, 19, 23, 59),
    toFake: ['Date', 'setInterval', 'clearInterval'],
  });
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset('read');
});

it('«أحدث الرسائل» (compiled): one clock for the rows; «11:00 م» turns into the date after midnight', async () => {
  const timers = vi.spyOn(globalThis, 'setInterval');
  mockApi.onRead(() => ({ items: [1, 2, 3].map(thread), total: 3, page: 1, pageSize: 30 }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecentInbox />
    </QueryClientProvider>,
  );
  await screen.findByText('ولي أمر 1');
  const times = () => [...document.querySelectorAll('li time')].map((el) => el.textContent);
  expect(times()).toEqual(['11:00 م', '11:00 م', '11:00 م']);
  expect(minuteTimers(timers)).toBe(1);
  act(() => {
    vi.advanceTimersByTime(2 * 60_000);
  });
  expect(times().every((text) => text !== '11:00 م' && text.includes('19'))).toBe(true);
});
