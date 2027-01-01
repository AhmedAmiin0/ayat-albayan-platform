import { currentServerNow } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY, PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { takeHandoff } from '@ab/mobile-kit/room';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import type { ComponentProps } from 'react';
import { Linking } from 'react-native';
import { FamilyChatScreen } from '@/chat';
import { lesson } from '@/portal/portal.fixtures';
import * as chat from './family-chat.fixtures';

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
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  useNativeRoom: () => ({ data: {} }),
}));

const LESSON = lesson(currentServerNow(), -10);
const ROOM = { kind: 'lesson', id: LESSON.id } as const;
const ANSWER = {
  ...{ url: 'wss://lk', token: 'tok', room: 'r1', role: 'guest' },
  expires_at: LESSON.ends_at,
};
let mockFront = true;
const navigation = { isFocused: () => mockFront, addListener: () => () => undefined };
type Navigation = ComponentProps<typeof NavigationContext>['value'];

/** The chat of a running lesson, its join pressed; `answer` lets the server's join answer come. */
async function pressJoin(inApp: boolean) {
  const reads: Record<string, unknown> = {
    [chat.RUNNING_PATH]: chat.running(),
    [chat.WINDOW_PATH]: chat.windowIn(120),
    [chat.MESSAGES_PATH]: chat.pageOf(),
    [`/portal/students/${chat.STUDENT}/lessons`]: { lessons: [LESSON] },
    '/portal/me': chat.ME,
  };
  mockApi.onRead(async ({ path }) => reads[path] ?? { enabled: false, peers: [] });
  const join: { answer: (body: object) => void } = { answer: () => undefined };
  mockApi.onWrite(
    () =>
      new Promise((resolve) => {
        join.answer = resolve;
      }),
  );
  const client = freshQueryClient();
  const config = { ...PUBLIC_SETTING_DEFAULTS, custom: {}, family_meetings_in_app: inApp };
  client.setQueryData(PUBLIC_CONFIG_QUERY_KEY, config);
  await renderWithQuery(
    <NavigationContext value={navigation as unknown as Navigation}>
      <FamilyChatScreen />
    </NavigationContext>,
    client,
  );
  await fireEvent.press(await screen.findByRole('button', { name: t.lessonLive.join }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  return async () => act(async () => join.answer(ANSWER));
}
const joinButton = () => screen.getByRole('button', { name: t.lessonLive.join });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  mockFront = true;
  takeHandoff(ROOM);
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

test('the chat still in front when the join is answered: the room opens', async () => {
  const answer = await pressJoin(true);
  await answer();
  await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
  expect(takeHandoff(ROOM)).toMatchObject({ token: 'tok' });
});

test('the chat left before the join is answered: no room, no token, no busy button', async () => {
  const answer = await pressJoin(true);
  await waitFor(() => expect(joinButton()).toBeBusy());
  mockFront = false;
  await answer();
  await waitFor(() => expect(joinButton()).not.toBeBusy());
  expect(router.push).not.toHaveBeenCalled();
  expect(takeHandoff(ROOM)).toBeNull();
});

test('the same for a lesson that opens in the browser', async () => {
  const answer = await pressJoin(false);
  mockFront = false;
  await answer();
  await waitFor(() => expect(joinButton()).not.toBeBusy());
  expect(Linking.openURL).not.toHaveBeenCalled();
});
