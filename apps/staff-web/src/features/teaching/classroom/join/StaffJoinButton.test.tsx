import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { StaffJoinButton } from './StaffJoinButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const L = lesson({
  id: '00000000-0000-4000-8000-0000000000a7',
  status: 'scheduled',
  starts_at: '2026-10-03T16:00:00.000Z',
  minutes: 60,
});
const show = (l = L) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffJoinButton lesson={l} />
    </QueryClientProvider>,
  );

describe('StaffJoinButton «افتح الحلقة الآن»', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T14:00:00.000Z'));
  });
  afterEach(() => {
    cleanup();
    mockApi.reset('write');
    vi.useRealTimers();
  });

  it('before the window: only «افتح الحلقة الآن» and when the room opens, no idle join', () => {
    show();
    expect(screen.getByRole('button', { name: t.classroom.openNow })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.classroom.enter })).toBeNull();
    expect(screen.queryByRole('link', { name: t.classroom.enter })).toBeNull();
    expect(screen.getByText(/15:45|3:45/)).toBeTruthy();
  });

  it('inside the window: only the join link, no «افتح الحلقة الآن»', () => {
    vi.setSystemTime(new Date('2026-10-03T15:55:00.000Z'));
    show();
    expect(screen.getByRole('link', { name: t.classroom.enter })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.classroom.openNow })).toBeNull();
  });

  it('after the lesson: the closed join and its hint, never «افتح الحلقة الآن»', () => {
    vi.setSystemTime(new Date('2026-10-04T12:00:00.000Z'));
    show();
    expect(screen.getByRole('button', { name: t.classroom.enter })).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.getByText(t.classroom.closedHint)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.classroom.openNow })).toBeNull();
  });

  it('opening the room turns the join button on at once', async () => {
    mockApi.onWrite(() => ({
      state: 'open',
      opens_at: '2026-10-03T14:00:00.000Z',
      closes_at: 'x',
      room_opened_at: '2026-10-03T14:00:00.000Z',
    }));
    show();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.openNow }));
    const link = await screen.findByRole('link', { name: t.classroom.enter });
    expect(link.getAttribute('href')).toBe('/classroom/00000000-0000-4000-8000-0000000000a7');
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/00000000-0000-4000-8000-0000000000a7/room/open',
      body: undefined,
    });
    expect(screen.queryByRole('button', { name: t.classroom.openNow })).toBeNull();
    expect(screen.getByText(t.classroom.openedHint)).toBeTruthy();
  });

  it('a room already opened (room_opened_at) needs no button', () => {
    show({ ...L, room_opened_at: '2026-10-03T13:30:00.000Z' });
    expect(screen.getByRole('link', { name: t.classroom.enter })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.classroom.openNow })).toBeNull();
  });

  it('shows why the room could not be opened', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'lesson_not_open' })));
    show();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.openNow }));
    expect(await screen.findByText(t.classroom.error.lesson_not_open)).toBeTruthy();
  });

  it('nothing for a cancelled lesson', () => {
    show({ ...L, status: 'cancelled_by_admin' });
    expect(screen.queryByText(t.classroom.enter)).toBeNull();
    expect(screen.queryByText(t.classroom.openNow)).toBeNull();
  });
});
