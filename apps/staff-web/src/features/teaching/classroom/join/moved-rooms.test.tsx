import type { RoomJoinResult } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { fakeClient, type FakeClient } from '@ab/web-kit/testing';
import { StudentLinkPage } from '@/features/teaching/classroom/student-link/StudentLinkPage';
import { GuestJoinPage } from './GuestJoinPage';
import { StaffClassroomPage } from './StaffClassroomPage';

const JOIN: RoomJoinResult = { url: 'wss://lk', token: 'one', room: 'lesson-1', role: 'guest' };
const AGAIN: RoomJoinResult = { ...JOIN, token: 'two' };
const OPEN = {
  id: '00000000-0000-4000-8000-0000000000a1',
  starts_at: '2026-10-05T16:00:00.000Z',
  ends_at: '2026-10-05T17:00:00.000Z',
  teacher_name: 'أبرار',
  window: {
    state: 'open',
    opens_at: '2026-10-05T15:45:00.000Z',
    closes_at: '2026-10-05T19:00:00.000Z',
  },
};
const A_WHILE_MS = 10 * 60_000;
let later = 0;

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

const show = (page: ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);

/** The room moves; the page's second join is answered only when the test says so. */
async function move(client: FakeClient, hold: (answer: Promise<unknown>) => void) {
  await waitFor(() => expect(client.connect).toHaveBeenCalledOnce());
  const answer = vi.fn<(join: unknown) => void>();
  hold(new Promise<unknown>((resolve) => void answer.mockImplementation(resolve)));
  act(() => client.push({ camOn: true }));
  act(() => client.push({ status: 'moved', camOn: false }));
  return answer;
}

const movingShown = async (client: FakeClient, land: () => void) => {
  expect(await screen.findByText(t.roomFlow.moving.title)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  land();
  const asBefore = { mic: false, cam: true };
  await waitFor(() =>
    expect(client.connect).toHaveBeenLastCalledWith(
      'wss://lk',
      'two',
      expect.objectContaining(asBefore),
    ),
  );
};

describe('a page whose room moves says so, then joins with the same devices on', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.useFakeTimers({ toFake: ['Date'] });
    later += A_WHILE_MS;
    vi.setSystemTime(Date.parse('2026-10-05T16:05:00Z') + later);
    return () => void vi.useRealTimers();
  });

  it('for the staff', async () => {
    const client = fakeClient();
    const join = vi.fn().mockResolvedValueOnce(JOIN);
    show(<StaffClassroomPage lessonId="l-1" make={() => client} join={join} />);
    const answer = await move(client, (held) => join.mockReturnValueOnce(held));
    await movingShown(client, () => answer(AGAIN));
  });

  it('for a guest link, not its name form again', async () => {
    const client = fakeClient();
    fetchMock.mockResolvedValueOnce(json(JOIN));
    show(<GuestJoinPage linkToken="tok-1" knownStudent make={() => client} />);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.guest.join }));
    const answer = await move(client, (held) => fetchMock.mockReturnValueOnce(held));
    await movingShown(client, () => answer(json(AGAIN)));
  });

  it('for a student’s own link', async () => {
    const client = fakeClient();
    fetchMock.mockResolvedValueOnce(json({ first_name: 'سهيلة', lesson: OPEN }));
    fetchMock.mockResolvedValueOnce(json(JOIN));
    show(<StudentLinkPage token="tok-1" make={() => client} />);
    fireEvent.click(await screen.findByRole('button', { name: t.studentLink.page.enter }));
    const answer = await move(client, (held) => fetchMock.mockReturnValueOnce(held));
    await movingShown(client, () => answer(json(AGAIN)));
  });
});
