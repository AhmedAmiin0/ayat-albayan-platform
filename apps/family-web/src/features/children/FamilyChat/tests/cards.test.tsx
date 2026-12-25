import type { ChannelCard } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { channelMessage, channelPage, kid } from '@ab/web-kit/testing';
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
interface Overlay {
  join: { room: string };
  joinAgain: () => Promise<unknown>;
}
vi.mock('@ab/web-kit/room', async (orig) => ({
  ...(await orig<object>()),
  RoomOverlay: ({ join, joinAgain }: Overlay) => (
    <div role="dialog">
      {join.room}
      <button onClick={() => void joinAgain()} />
    </div>
  ),
}));
const warm = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/classroom/room/engine/room-engine', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: warm,
}));

const invite: ChannelCard = { type: 'meeting_invite', meeting_id: MEETING, starts_at: null };
const card = channelMessage({
  ...{ id: 'k1', kind: 'card', card: invite, body: '', sender_role: 'system', sender_name: '' },
});
const READS: Record<string, unknown> = {
  [MESSAGES_PATH]: channelPage({ messages: [card] }),
  [RUNNING_PATH]: IDLE,
  [WINDOW_PATH]: NO_WINDOW,
};
const joined = { url: 'wss://lk.example.org', token: 'jwt', room: `meeting-${MEETING}`, role: 'guest' };

function show() {
  mockApi.onRead(async ({ path }) => READS[path] ?? { enabled: false, peers: [] });
  renderAt(<FamilyChat student={kid({ id: STUDENT })} />);
}

afterEach(() => mockApi.reset());

describe('a meeting invite card in the family chat (docs/72 Part 7 item 8)', () => {
  it('«open» joins the meeting on the portal route and opens its room over the chat', async () => {
    mockApi.onWrite(async () => joined);
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.studentChannel.cards.open }));
    expect((await screen.findByRole('dialog')).textContent).toBe(`meeting-${MEETING}`);
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'POST', path: MEETING_JOIN_PATH }),
    );
  });

  it('a meeting that moved is joined again by the same call', async () => {
    mockApi.onWrite(async () => joined);
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.studentChannel.cards.open }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button'));
    const joins = () => mockApi.writes().filter(({ path }) => path === MEETING_JOIN_PATH);
    await waitFor(() => expect(joins()).toHaveLength(2));
  });

  it('fetches the call SDK with the press, while the API admits the student', async () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    show();
    const open = await screen.findByRole('button', { name: t.studentChannel.cards.open });
    warm.mockClear();
    fireEvent.click(open);
    await waitFor(() => expect(warm).toHaveBeenCalledOnce());
  });

  it('an ended meeting: no room, the reason under the lesson bar', async () => {
    mockApi.onWrite(async () => {
      throw new ApiError(410, { code: 'meeting_ended' });
    });
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.studentChannel.cards.open }));
    expect(await screen.findByText(t.classroom.error.meeting_ended)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
