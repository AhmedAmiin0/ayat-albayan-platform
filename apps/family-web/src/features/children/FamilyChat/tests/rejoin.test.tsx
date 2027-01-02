import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { PressMemory } from '@ab/web-kit/room';
import { channelPage, kid } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { FamilyChat } from '@/features/children/FamilyChat';
import { IDLE, MEETING, MESSAGES_PATH, RUNNING_PATH, STUDENT } from './family-chat.fixtures';

interface RoomProps {
  onRejoin: () => void;
  presses?: PressMemory;
}

const rooms = vi.hoisted((): { opened: RoomProps[] } => ({ opened: [] }));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/room', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: () => undefined,
  RoomOverlay: (props: RoomProps) => {
    rooms.opened.push(props);
    return <button onClick={props.onRejoin}>{t.classroom.rejoin}</button>;
  },
}));

const NOW = '2026-12-18T14:10:00.000Z';
const running = {
  ...{ id: MEETING, title: 'متابعة', starts_at: null, planned_end_at: null },
  ...{ opens_at: '2026-12-18T14:00:00.000Z', closes_at: '2026-12-18T16:00:00.000Z' },
};
const ROOM = `meeting-${MEETING}`;

const join = async () => {
  const bar = await screen.findByRole('region', { name: t.meetingLive.open });
  fireEvent.click(within(bar).getByRole('button', { name: t.meetingLive.joinLabel }));
  return screen.findByRole('button', { name: t.classroom.rejoin });
};

it('a meeting joined again from the chat still knows the camera was closed', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === `/portal/students/${STUDENT}/meetings/running`)
      return { running, server_now: NOW };
    return { [MESSAGES_PATH]: channelPage(), [RUNNING_PATH]: IDLE }[path] ?? { enabled: false };
  });
  mockApi.onWrite(async () => ({ url: 'wss://lk', token: 'jwt', room: ROOM, role: 'guest' }));
  renderAt(<FamilyChat student={kid({ id: STUDENT })} />);
  const again = await join();
  rooms.opened.at(-1)?.presses?.keep(ROOM, { cam: false });
  fireEvent.click(again);
  await waitFor(() => expect(screen.queryByText(t.classroom.rejoin)).toBeNull());
  await join();
  expect(rooms.opened.at(-1)?.presses?.of(ROOM)).toEqual({ cam: false });
});
