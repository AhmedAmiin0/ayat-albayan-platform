import { ApiError, currentServerNow } from '@ab/client-core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { FamilyChatScreen } from '@/chat';
import { student } from '@/portal/portal.fixtures';
import {
  LESSON,
  ME,
  MESSAGES_PATH,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  cardRow,
  idle,
  pageOf,
  running,
} from './family-chat.fixtures';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: '11111111-1111-4111-8111-111111111111' }),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/clock/phone-tz', () => ({ phoneTz: () => 'Asia/Tokyo' }));

const MEETING = '33333333-3333-4333-8333-333333333333';
const FILE = {
  ...{ type: 'lesson_resource', lesson_id: LESSON, kind: 'file' },
  resource_id: '44444444-4444-4444-8444-444444444444',
};
const NOTHING = { running: null, next_opens_at: null, server_now: '2026-12-18T14:00:00.000Z' };
let cancelled = false;
const show = async (reads: Record<string, unknown>) => {
  mockApi.onRead(async ({ path }) => {
    const base: Record<string, unknown> = {
      ...{ [RUNNING_PATH]: idle(), '/portal/me': ME },
      [WINDOW_PATH]: { next: null, server_now: idle().server_now },
      [`/portal/students/${STUDENT}/lessons/${LESSON}/resources`]: { items: [] },
      ...reads,
    };
    if (path === `/portal/students/${STUDENT}/lessons`) throw new ApiError(500, null);
    if (cancelled && path.endsWith('/meetings/running')) return NOTHING;
    return base[path] ?? { enabled: false, peers: [] };
  });
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
};
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

beforeEach(() => {
  mockApi.reset();
  cancelled = false;
});
afterEach(() => jest.useRealTimers());

test('a file that did not open, then a join that failed: the join’s words, and back', async () => {
  const FAILED = t.portal.app.lesson.joinFailed;
  await show({ [MESSAGES_PATH]: pageOf([cardRow(FILE)]), [RUNNING_PATH]: running() });
  await press(t.studentChannel.cards.open);
  expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
  await press(t.lessonLive.join);
  expect(await screen.findByText(FAILED)).toBeTruthy();
  expect(screen.queryByText(t.portal.fileFailed)).toBeNull();
  await press(t.studentChannel.cards.open);
  expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
  expect(screen.queryByText(FAILED)).toBeNull();
});

test('the meeting’s start reads the same on its bar and its card, in the viewer’s zone', async () => {
  const now = currentServerNow().getTime();
  // 09:30 of the day after next: 18:30 in the viewer's zone, 12:30 in the student's.
  const starts_at = `${new Date(now + 48 * 3_600_000).toISOString().slice(0, 10)}T09:30:00.000Z`;
  const server_now = new Date(Date.parse(starts_at) - 600_000).toISOString();
  const meeting = {
    ...{ id: MEETING, title: 'متابعة', starts_at, planned_end_at: null },
    ...{ opens_at: server_now, closes_at: '2999-01-01T00:00:00.000Z' },
  };
  const invite = { type: 'meeting_invite', meeting_id: MEETING, starts_at };
  await show({
    [MESSAGES_PATH]: pageOf([cardRow(invite)]),
    [`/portal/students/${STUDENT}/meetings/running`]: { running: meeting, server_now },
    '/portal/me': { ...ME, students: [student({ id: STUDENT, tz: 'Asia/Riyadh' })] },
  });
  expect(await screen.findAllByText(/18:30/)).toHaveLength(2);
  expect(screen.queryByText(/12:30/)).toBeNull();
});

test('a closed chat hears no event: a cancelled meeting’s bar leaves without a tap', async () => {
  jest.useFakeTimers();
  const now = currentServerNow().getTime();
  const [server_now, closes_at] = [0, 3_600_000].map((ms) => new Date(now + ms).toISOString());
  const instant = { starts_at: null, planned_end_at: null, opens_at: server_now };
  const answer = {
    running: { id: MEETING, title: 'متابعة', ...instant, closes_at },
    ...{ next_opens_at: null, server_now },
  };
  const reads: Record<string, unknown> = {
    [MESSAGES_PATH]: { ...pageOf(), open: false, closed_reason: 'no_teacher' },
    [`/portal/students/${STUDENT}/meetings/running`]: answer,
  };
  await show(reads);
  expect(await screen.findByText(t.meetingLive.open)).toBeTruthy();
  cancelled = true;
  await act(async () => jest.advanceTimersByTimeAsync(61_000));
  expect(screen.queryByText(t.meetingLive.open)).toBeNull();
});
