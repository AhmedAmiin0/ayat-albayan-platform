import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { channelPage, kid } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { FamilyChat } from '@/features/children/FamilyChat';
import {
  IDLE,
  MEETING,
  MEETING_JOIN_PATH,
  MESSAGES_PATH,
  NO_WINDOW,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
} from './family-chat.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/room', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: () => undefined,
  RoomOverlay: ({ join, onRejoin }: { join: { room: string }; onRejoin: () => void }) => (
    <div role="dialog">
      {join.room}
      <button onClick={onRejoin}>leave</button>
    </div>
  ),
}));

const NOW = '2026-12-18T14:10:00.000Z';
const OPEN = {
  running: {
    ...{ id: MEETING, title: 'متابعة', starts_at: null, planned_end_at: null },
    ...{ opens_at: '2026-12-18T14:00:00.000Z', closes_at: '2026-12-18T16:00:00.000Z' },
  },
  server_now: NOW,
};
const NONE = { running: null, server_now: NOW };
const PATH = `/portal/students/${STUDENT}/meetings/running`;
const joined = {
  url: 'wss://lk.example.org',
  token: 'jwt',
  room: `meeting-${MEETING}`,
  role: 'guest',
};

/** The meeting read answers `meetings` in turn, the last one from then on. */
function show(...meetings: object[]) {
  const answers: Record<string, unknown> = {
    ...{ [MESSAGES_PATH]: channelPage(), [RUNNING_PATH]: IDLE, [WINDOW_PATH]: NO_WINDOW },
  };
  const next = () => (meetings.length > 1 ? meetings.shift() : meetings[0]);
  mockApi.onRead(async ({ path }) =>
    path === PATH ? next() : (answers[path] ?? { enabled: false, peers: [] }),
  );
  renderAt(<FamilyChat student={kid({ id: STUDENT })} />);
}
const join = async () => {
  const bar = await screen.findByRole('region', { name: t.meetingLive.open });
  fireEvent.click(within(bar).getByRole('button', { name: t.meetingLive.joinLabel }));
};

afterEach(() => mockApi.reset());

describe('the running meeting in the family chat (docs/81 §3)', () => {
  it('«انضم» joins on the portal route and opens the room over the page', async () => {
    mockApi.onWrite(async () => joined);
    show(OPEN);
    await join();
    expect((await screen.findByRole('dialog')).textContent).toContain(`meeting-${MEETING}`);
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'POST', path: MEETING_JOIN_PATH }),
    );
    expect(screen.queryByRole('region', { name: t.meetingLive.open })).toBeNull();
  });

  it('a meeting that ended meanwhile: the reason in words, and the bar goes', async () => {
    mockApi.onWrite(async () => {
      throw new ApiError(410, { code: 'meeting_ended' });
    });
    show(OPEN, NONE);
    await join();
    expect(await screen.findByText(t.classroom.error.meeting_ended)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: t.meetingLive.open })).toBeNull(),
    );
    expect(screen.getByText(t.classroom.error.meeting_ended)).toBeTruthy();
  });

  it('while its join is on its way the bar says so', async () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    show(OPEN);
    await join();
    expect(await screen.findByRole('button', { name: t.meetingLive.joining })).toBeTruthy();
  });

  it('leaving the room reads the meeting again', async () => {
    mockApi.onWrite(async () => joined);
    show(OPEN, NONE);
    await join();
    fireEvent.click(await screen.findByRole('button', { name: 'leave' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: t.meetingLive.open })).toBeNull(),
    );
  });

  it('no meeting: no bar, the lesson bar as before', async () => {
    show(NONE);
    expect(await screen.findByText(t.lessonLive.call.noLesson)).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.meetingLive.open })).toBeNull();
  });
});
