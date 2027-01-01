import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { FamilyChatScreen } from '@/chat';
import { useRoomsInApp } from '@/room';
import { mockCall } from '@ab/testing/mock-call';
import {
  ME,
  MESSAGES_PATH,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  cardRow,
  idle,
  pageOf,
} from './family-chat.fixtures';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: () => ({ id: '11111111-1111-4111-8111-111111111111' }),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/room', () => ({
  ...jest.requireActual('@/room'),
  useRoomsInApp: jest.fn(() => true),
}));

const MEETING = '33333333-3333-4333-8333-333333333333';
const invite = { type: 'meeting_invite', meeting_id: MEETING, starts_at: null };
const MEETING_PATH = `/portal/students/${STUDENT}/meetings/running`;
const open = (meeting: object | null = null) => {
  const now = idle().server_now;
  return {
    running: meeting && { ...meeting, opens_at: now, closes_at: '2999-01-01T00:00:00.000Z' },
    server_now: now,
  };
};
const show = async (meeting: object | null = null) => {
  const answers: Record<string, unknown> = {
    [MESSAGES_PATH]: pageOf([cardRow(invite)]),
    [RUNNING_PATH]: idle(),
    [WINDOW_PATH]: { next: null, server_now: idle().server_now },
    '/portal/me': ME,
    [MEETING_PATH]: open(meeting),
  };
  mockApi.onRead(async ({ path }) => answers[path] ?? { enabled: false, peers: [] });
  await renderWithQuery(<FamilyChatScreen />, freshQueryClient());
  return screen.findByRole('button', { name: t.studentChannel.cards.open });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('lessons open in the app: an invite card opens the meeting’s room screen', async () => {
  await fireEvent.press(await show());
  await waitFor(() =>
    expect(router.navigate).toHaveBeenCalledWith(`/meeting/${MEETING}?student=${STUDENT}`),
  );
});

test('no in-app room: the invite opens the child’s chat on the family web', async () => {
  jest.mocked(useRoomsInApp).mockReturnValue(false);
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await fireEvent.press(await show());
  await waitFor(() =>
    expect(openURL).toHaveBeenCalledWith(
      `https://family.ayatalbayan.com/children/${STUDENT}?tab=chat`,
    ),
  );
  expect(router.navigate).not.toHaveBeenCalled();
});

const running = { id: MEETING, title: 'متابعة', starts_at: null, planned_end_at: null };
const joinMeeting = async () => {
  await show(running);
  await fireEvent.press(await screen.findByRole('button', { name: t.meetingLive.joinLabel }));
};

test('the running meeting’s bar joins the way its card does: the room, or the family web', async () => {
  jest.mocked(useRoomsInApp).mockReturnValue(true);
  await joinMeeting();
  await waitFor(() =>
    expect(router.navigate).toHaveBeenCalledWith(`/meeting/${MEETING}?student=${STUDENT}`),
  );
});

test('the bar with no in-app room opens the child’s chat on the family web', async () => {
  jest.mocked(useRoomsInApp).mockReturnValue(false);
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await joinMeeting();
  await waitFor(() =>
    expect(openURL).toHaveBeenCalledWith(
      `https://family.ayatalbayan.com/children/${STUDENT}?tab=chat`,
    ),
  );
});

test('a browser that did not open is told under the bar', async () => {
  jest.mocked(useRoomsInApp).mockReturnValue(false);
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
  await joinMeeting();
  expect(await screen.findByText(t.meetingLive.openFailed)).toBeTruthy();
});
