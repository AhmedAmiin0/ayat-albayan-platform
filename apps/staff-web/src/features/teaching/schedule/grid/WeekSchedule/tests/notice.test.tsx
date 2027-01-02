import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WeekSchedule } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule';
import type { LessonDrawerProps } from '@/features/teaching/schedule/lesson/LessonDrawer';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview } from '@/features/teaching/schedule/overview-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
// The drawer has its own tests; here only what its words become.
vi.mock('@/features/teaching/schedule/lesson/LessonDrawer', () => ({
  LessonDrawer: ({ onDone }: LessonDrawerProps) => (
    <>
      <button type="button" onClick={() => onDone('phone them', 20_000)}>
        long
      </button>
      <button type="button" onClick={() => onDone('moved')}>
        short
      </button>
    </>
  ),
}));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-10-03T09:00:00.000Z') });
  const week = overview([lesson({ id: 'a', status: 'scheduled' })]);
  mockApi.onRead(({ path }) => Promise.resolve(path.startsWith('/lessons/overview') ? week : []));
});
afterEach(() => vi.useRealTimers());

const after = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

it('who is to be phoned can be read for twenty seconds; other words for five', async () => {
  renderWithClient(<WeekSchedule search={{}} onSearch={vi.fn()} />);
  const [card] = await screen.findAllByRole('button', { name: /5:00/ });
  fireEvent.click(card ?? document.body);
  fireEvent.click(await screen.findByRole('button', { name: 'long' }));
  await after(15_000);
  expect(screen.getByText('phone them')).toBeTruthy();
  await after(6000);
  expect(screen.queryByText('phone them')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'short' }));
  await after(6000);
  expect(screen.queryByText('moved')).toBeNull();
});
