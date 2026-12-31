import type { ChannelCard } from '@ab/shared';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { channelMessage, channelPage, kid } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { FamilyChat } from '@/features/children/FamilyChat';
import {
  LESSON,
  MEETING,
  MEETING_JOIN_PATH,
  MESSAGES_PATH,
  NO_WINDOW,
  RESOURCE,
  RESOURCES_PATH,
  RUNNING_PATH,
  STUDENT,
  TARGET_PATH,
  WINDOW_PATH,
  fakeTab,
  meetingDay as at,
  running,
  scheduledMeeting as meeting,
  target,
} from './family-chat.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/room', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: () => undefined,
}));

const W = t.meetingLive;
const R = t.meetings.internal.refusal;
const OTHER = '55555555-5555-4555-8555-555555555555';
const card = (id: string, body: ChannelCard) =>
  channelMessage({ ...{ id, kind: 'card', card: body, body: '' }, sender_role: 'system' });
const INVITE = card('k1', { type: 'meeting_invite', meeting_id: MEETING, starts_at: at('14:00') });
const FILE = card('k2', {
  ...{ type: 'lesson_resource', resource_id: RESOURCE, lesson_id: LESSON },
  kind: 'file',
});

interface Reads {
  now?: string;
  meeting?: object | null;
  messages?: ReturnType<typeof card>[];
  lesson?: object;
}
function show(reads: Reads, shownMs = Date.now()) {
  const serverNow = () => new Date(Date.parse(at(reads.now ?? '14:10')) + Date.now() - shownMs);
  mockApi.onRead(async ({ path }) => {
    const answers: Record<string, unknown> = {
      [MESSAGES_PATH]: channelPage({ messages: reads.messages ?? [INVITE] }),
      [RUNNING_PATH]: reads.lesson ?? { running: null, server_now: at('13:00') },
      ...{ [WINDOW_PATH]: NO_WINDOW, [RESOURCES_PATH]: { items: [] } },
      [TARGET_PATH]: target({ url: null }),
      [`/portal/students/${STUDENT}/meetings/running`]: {
        ...{ running: reads.meeting ?? null, server_now: serverNow().toISOString() },
      },
    };
    return answers[path] ?? { enabled: false, peers: [] };
  });
  renderAt(<FamilyChat student={kid({ id: STUDENT, tz: 'Asia/Riyadh' })} />);
}
const refuse = (code: string, more: object = {}) =>
  mockApi.onWrite(async () => {
    throw new ApiError(403, { code, ...more });
  });
const joining = expect.objectContaining({ path: MEETING_JOIN_PATH });
const pressCard = async () =>
  fireEvent.click(await screen.findByRole('button', { name: t.studentChannel.cards.open }));
const bar = async () => screen.findByRole('region', { name: W.open });

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
  mockApi.reset();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('one meeting’s bar beside another meeting’s card', () => {
  it('the card’s refusal names its own meeting; the bar’s stays joinable', async () => {
    refuse('join_closed');
    show({ meeting: meeting({ id: OTHER }) });
    await bar();
    await pressCard();
    const line = await screen.findByText(new RegExp(R.closed));
    expect(line.textContent).toMatch(/18 ديسمبر 5:00 م/);
    expect(within(await bar()).getByRole('button', { name: W.joinLabel })).toBeTruthy();
  });

  it('while the card’s join is on its way the bar is not busy', async () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    show({ meeting: meeting({ id: OTHER }) });
    await bar();
    await pressCard();
    await waitFor(() => expect(mockApi.writes()).toContainEqual(joining));
    expect(within(await bar()).queryByRole('button', { name: W.joining })).toBeNull();
  });
});

describe('a refusal goes when it is no longer true, or something newer failed', () => {
  it('refused as too early, then its window opens: the bar comes and the words go', async () => {
    refuse('join_not_open_yet', { opens_at: at('13:45') });
    show({ now: '13:44', meeting: meeting() });
    await pressCard();
    expect(await screen.findByText(/4:45 م/)).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(75_000));
    expect(screen.getByRole('region', { name: /5:00 م/ })).toBeTruthy();
    expect(screen.queryByText(/4:45 م/)).toBeNull();
  });

  it('the bar’s own join refused for another reason: said, though the bar is still open', async () => {
    refuse('room_full');
    show({ meeting: meeting() });
    fireEvent.click(within(await bar()).getByRole('button', { name: W.joinLabel }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('a file that did not open, then a lesson with no way in: the lesson’s words alone', async () => {
    fakeTab();
    show({ messages: [FILE], lesson: running() });
    await pressCard();
    expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: t.lessonLive.join }));
    expect(await screen.findByText(t.portal.joinLink.noLink)).toBeTruthy();
    expect(screen.queryByText(t.portal.fileFailed)).toBeNull();
  });

  it('a refused meeting, then a file that did not open: the file’s words alone', async () => {
    fakeTab();
    refuse('join_closed');
    show({ messages: [INVITE, FILE] });
    const name = t.studentChannel.cards.open;
    const [invite, file] = await screen.findAllByRole('button', { name });
    if (invite) fireEvent.click(invite);
    expect(await screen.findByText(R.closed)).toBeTruthy();
    if (file) fireEvent.click(file);
    expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
    expect(screen.queryByText(R.closed)).toBeNull();
  });
});
