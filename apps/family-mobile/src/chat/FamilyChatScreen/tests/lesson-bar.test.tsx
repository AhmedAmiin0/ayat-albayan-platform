import { currentServerNow } from '@ab/client-core';
import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { FamilyChatScreen } from '@/chat';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { lesson } from '@/portal/portal.fixtures';
import { mockCall } from '@ab/testing/mock-call';
import {
  ME,
  MESSAGES_PATH,
  RUNNING_PATH,
  STUDENT,
  WINDOW_PATH,
  idle,
  pageOf,
  running,
  windowIn,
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
const mockEnter = jest.fn();
let mockInApp = true;
jest.mock('@/room', () => ({
  ...jest.requireActual('@/room/room-way'),
  enterRoom: (link: unknown) => mockEnter(link),
  useRoomsInApp: () => mockInApp,
}));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));

const W = t.lessonLive;
const IN_ROOM = { studentId: STUDENT, lessonId: '22222222-2222-4222-8222-222222222222' };
const LESSONS_PATH = `/portal/students/${STUDENT}/lessons`;
const CLASSROOM = lesson(currentServerNow(), -10);
const show = (reads: { running?: object; window?: object; lessons?: () => Promise<unknown> }) => {
  const answers: Record<string, unknown> = {
    [RUNNING_PATH]: reads.running ?? idle(),
    [WINDOW_PATH]: reads.window ?? windowIn(120),
    [MESSAGES_PATH]: pageOf(),
    '/portal/me': ME,
  };
  const lessons = reads.lessons ?? (async () => ({ lessons: [CLASSROOM] }));
  mockApi.onRead(async ({ path }) =>
    path === LESSONS_PATH ? lessons() : (answers[path] ?? { enabled: false, peers: [] }),
  );
  return renderWithQuery(<FamilyChatScreen />, freshQueryClient());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockInApp = true;
  mockRunning = false;
  mockEnter.mockResolvedValue(undefined);
});

test('before the window: the kit’s call button, disabled, the next lesson’s time as its hint', async () => {
  await show({});
  const hint = new RegExp(`^${W.call.nextLesson.replace('{time}', '')}`);
  expect(await screen.findByText(hint)).toBeTruthy();
  const button = screen.getByRole('button', { name: W.call.call });
  expect(button).toBeDisabled();
  expect(button.props.accessibilityHint).toMatch(hint);
  await fireEvent.press(button);
  expect(mockEnter).not.toHaveBeenCalled();
});

test('inside the window: the call goes into the lesson’s room', async () => {
  await show({ window: windowIn(5) });
  await screen.findByText(new RegExp(`^${W.call.openUntil.replace('{time}', '')}`));
  await fireEvent.press(screen.getByRole('button', { name: W.call.call }));
  await waitFor(() => expect(mockEnter).toHaveBeenCalledWith(IN_ROOM));
});

test('a running lesson: the kit’s banner, its minutes, and «انضم» into the lesson', async () => {
  await show({ running: running() });
  expect(await screen.findByText(counted(W.elapsed, 12), { exact: false })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: W.join }));
  await waitFor(() => expect(mockEnter).toHaveBeenCalledWith(IN_ROOM));
});

test('already inside: «عودة إلى الحلقة»', async () => {
  await show({ running: running({ inside: true }) });
  expect(await screen.findByRole('button', { name: W.back })).toBeTruthy();
});

const FAILED = t.portal.app.lesson.joinFailed;
const press = async () => fireEvent.press(await screen.findByRole('button', { name: W.join }));

test('a Meet lesson opens its own link, never our room', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const url = 'https://meet.example/abc';
  const meet = { ...CLASSROOM, way_in: 'external', meeting_url: url };
  await show({ running: running(), lessons: async () => ({ lessons: [meet] }) });
  await press();
  await waitFor(() => expect(open).toHaveBeenCalledWith(url));
  expect(mockEnter).not.toHaveBeenCalled();
});

test.each([
  ['not in the list', []],
  ['with no way in', [{ ...CLASSROOM, way_in: 'none' }]],
  ['on Meet with no link yet', [{ ...CLASSROOM, way_in: 'external', meeting_url: null }]],
])('a lesson %s opens the child’s page', async (_name, lessons) => {
  await show({ running: running(), lessons: async () => ({ lessons }) });
  await press();
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/child/${STUDENT}`));
  expect(screen.queryByText(FAILED)).toBeNull();
});

test('a failed read or a refused join says so under the bar', async () => {
  await show({ running: running(), lessons: async () => Promise.reject(new Error('boom')) });
  await press();
  expect(await screen.findByText(FAILED)).toBeTruthy();
});

test('while the lesson is read the button is busy', async () => {
  await show({ running: running(), lessons: async () => new Promise(() => undefined) });
  await press();
  await waitFor(() => expect(screen.getByRole('button', { name: W.join })).toBeBusy());
});

test('in a room already: back to it, with no read', async () => {
  mockRunning = true;
  const lessons = jest.fn(async () => ({ lessons: [CLASSROOM] }));
  await show({ running: running(), lessons });
  await press();
  await waitFor(() => expect(screen.getByRole('button', { name: W.join })).not.toBeBusy());
  expect(lessons).not.toHaveBeenCalled();
  expect(mockEnter).not.toHaveBeenCalled();
});
