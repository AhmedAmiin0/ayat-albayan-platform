import { LESSON, mockAnswers, pass, resetLinks, roomJoins, TOKEN } from './link-harness.fixture';
import { ApiError, currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { AccessibilityInfo, Platform } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import {
  back,
  enterRoom,
  ROOM_PATH,
  switchRoom,
  undisturbed,
  UNDISTURBED,
} from './running-room.fixture';
import { pressLink } from './warm-link.fixture';

// docs/72 Part 6: a lesson's link pressed while another lesson's room runs on this phone. The room
// is never left running under a link's screen: what cannot open now gives way to it.

const MINUTE = 60_000;
const SENT = `https://api.ayatalbayan.com/join/${TOKEN}`;
const LANDING = '/teacher/today';
const classroom = { where: 'classroom', lesson_id: LESSON, url: null };
const url = `https://app.ayatalbayan.com/classroom/${LESSON}`;
const opensIn = (ms: number) => {
  const opens = currentServerNow().getTime() + ms;
  const early = { ...classroom, where: 'external', url, opens_at: new Date(opens).toISOString() };
  mockAnswers.join = () => (currentServerNow().getTime() < opens ? early : classroom);
};
const refuse = (error: Error) => () => void (mockAnswers.join = () => Promise.reject(error));

beforeEach(resetLinks);

test.each([
  ['before its hour', () => opensIn(60 * MINUTE)],
  ['once it is open', () => void (mockAnswers.join = () => classroom)],
  ['an old link', refuse(new ApiError(404))],
  ['no connection', refuse(new TypeError('Network request failed'))],
  ['a 503', refuse(new ApiError(503))],
])(
  '%s: back in the running room, which was never left, with nothing over it',
  async (_, answer) => {
    const router = await enterRoom('teacher', LANDING);
    answer();
    await pressLink(SENT);
    await pass(1_000);
    expect(router.pathname()).toBe(ROOM_PATH);
    expect(undisturbed()).toEqual(UNDISTURBED);
    await back();
    expect(router.pathname()).toBe(LANDING);
    expect(nav.canGoBack()).toBe(false);
  },
);

test('an old link on its way back to the room says nothing, on screen or aloud', async () => {
  const system = jest.replaceProperty(Platform, 'OS', 'ios');
  const say = jest.mocked(AccessibilityInfo.announceForAccessibility);
  const router = await enterRoom('teacher', LANDING);
  mockAnswers.join = () => Promise.reject(new ApiError(404));
  await pressLink(SENT);
  expect(router.pathname()).toBe(`/link/join/${TOKEN}`);
  expect(screen.queryByText(t.appLinks.invalidBody)).toBeNull();
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(say).not.toHaveBeenCalled();
  system.restore();
});

test('a link that is none: back in the running room', async () => {
  const router = await enterRoom('teacher', LANDING);
  await pressLink('https://api.ayatalbayan.com/join/abc');
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});

test('the early lesson is entered later: its link pressed again once the first room is left', async () => {
  const router = await enterRoom('teacher', LANDING);
  opensIn(60 * MINUTE);
  await pressLink(SENT);
  await pass(50 * MINUTE);
  await switchRoom();
  await back();
  await pressLink(SENT);
  expect(await screen.findByText(t.appLinks.lessonWait)).toBeTruthy();
  await pass(11 * MINUTE);
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect(roomJoins()).toHaveLength(1);
});

test('a room its reader has left, still on screen, holds nobody back: the link waits', async () => {
  const router = await enterRoom('teacher', LANDING);
  await switchRoom();
  opensIn(MINUTE);
  await pressLink(SENT);
  expect(await screen.findByText(t.appLinks.lessonWait)).toBeTruthy();
  await pass(2 * MINUTE);
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
});

test('a room that starts beneath the waiting screen comes back in front of it', async () => {
  const router = await enterRoom('teacher', LANDING);
  await switchRoom();
  opensIn(60 * MINUTE);
  await pressLink(SENT);
  expect(await screen.findByText(t.appLinks.lessonWait)).toBeTruthy();
  await switchRoom();
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
});

test('home while the link is still read: the running room, not the landing', async () => {
  const router = await enterRoom('teacher', LANDING);
  mockAnswers.join = () => new Promise(() => undefined);
  await pressLink(SENT);
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});

test('a chat over the link, over the room: closing the chat is the room again', async () => {
  const router = await enterRoom('teacher', LANDING);
  mockAnswers.join = () => new Promise(() => undefined);
  await pressLink(SENT);
  await act(async () => nav.push('/teacher/today/report/1'));
  await back();
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});

test('a Google Meet lesson still opens its tab, with the running room beneath', async () => {
  const router = await enterRoom('teacher', LANDING);
  const meet = 'https://meet.google.com/abc';
  mockAnswers.join = () => ({ ...classroom, where: 'external', url: meet });
  await pressLink(SENT);
  await pass(1_000);
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[meet]]);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});
