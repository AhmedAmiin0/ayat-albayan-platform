import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApiError, opensAtText, t } from '@ab/web-kit';
import { GuestJoinPage } from './GuestJoinPage';

const OPENS = '2026-10-03T14:45:00.000Z';
const FAST_MS = 59_000;
const error = new ApiError(403, {
  code: 'outside_lesson_window',
  ...{ opens_at: OPENS, closes_at: '2026-10-03T15:30:00.000Z' },
});

/** The api client reads the server's time from every answer, a refusal too. */
async function refuse(): Promise<never> {
  learnServerTime(new Date(deviceNowMs() - FAST_MS).toUTCString(), deviceNowMs());
  throw error;
}
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  vi.useRealTimers();
});

it('a device 59 s fast says «open now» when the server opens, not a minute before', async () => {
  vi.setSystemTime(Date.parse(OPENS) - 10_000 + FAST_MS);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GuestJoinPage linkToken="tok-1" joinWith={refuse} />
    </QueryClientProvider>,
  );
  const name = screen.getByLabelText(new RegExp(t.classroom.guest.name));
  fireEvent.change(name, { target: { value: 'سلمى' } });
  fireEvent.click(screen.getByRole('button', { name: t.classroom.guest.join }));
  await settle();
  const early = opensAtText(OPENS, '12', new Date(OPENS));
  expect(screen.getByRole('alert').textContent).toBe(early);
  await settle(9_000);
  expect(screen.getByRole('alert').textContent).toBe(early);
  await settle(1_000);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe(t.classroom.guest.openNow);
});
