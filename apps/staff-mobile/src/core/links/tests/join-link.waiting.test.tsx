import {
  joinReads,
  LESSON,
  mockAnswers,
  openLink,
  pass,
  pressAgain,
  resetLinks,
  roomJoins,
  TOKEN,
} from './link-harness.fixture';
import { currentServerNow } from '@ab/client-core';
import { focusManager } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { act, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';

// docs/72 Part 6: a lesson's link pressed before its room opens, kept on screen until it does.

const MINUTE = 60_000;
const LINK = `/link/join/${TOKEN}`;
const ROOM = `room lesson ${LESSON}`;
const classroom = { where: 'classroom', lesson_id: LESSON, url: null };
/** The room opens this long after the press. */
const opensIn = (ms: number) => {
  const opens = currentServerNow().getTime() + ms;
  const page = `https://app.ayatalbayan.com/classroom/${LESSON}`;
  const opens_at = new Date(opens).toISOString();
  const early = { where: 'external', lesson_id: LESSON, url: page, opens_at };
  mockAnswers.join = () => (currentServerNow().getTime() < opens ? early : classroom);
};
const notOpen = () => screen.findByText(/^لم تُفتح الحلقة بعد/);
const aboveIt = async () => {
  await act(async () => nav.push('/teacher/today/report/1'));
  expect(await screen.findByText('report-form 1')).toBeTruthy();
};

beforeEach(async () => {
  jest.useFakeTimers();
  await resetLinks();
});

test('waiting on the screen: told of it, and let in by itself once the room opens, by one join', async () => {
  opensIn(MINUTE);
  const router = await openLink('teacher', LINK);
  expect(await notOpen()).toBeTruthy();
  expect(screen.getByText(t.appLinks.lessonWait)).toBeTruthy();
  await pass(30_000);
  expect([joinReads().length, roomJoins().length]).toEqual([1, 0]);
  await pass(35_000);
  expect(await screen.findByText(ROOM)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect([joinReads().length, roomJoins().length]).toEqual([2, 1]);
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test('a chat read and closed before the hour: still waiting, and let in then, by one join', async () => {
  opensIn(10 * MINUTE);
  const router = await openLink('teacher', LINK);
  await notOpen();
  await aboveIt();
  await pass(MINUTE);
  await pressAgain();
  expect(joinReads()).toHaveLength(1);
  await act(async () => nav.back());
  expect(await notOpen()).toBeTruthy();
  expect(screen.getByText(t.appLinks.lessonWait)).toBeTruthy();
  expect(roomJoins()).toHaveLength(0);
  await pass(10 * MINUTE);
  expect(await screen.findByText(ROOM)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect(roomJoins()).toHaveLength(1);
});

test('a screen above it past the hour: nothing is taken from its reader, and back is the landing', async () => {
  opensIn(MINUTE);
  const router = await openLink('teacher', LINK);
  await notOpen();
  await aboveIt();
  await pass(5 * MINUTE);
  await pressAgain();
  expect(joinReads()).toHaveLength(1);
  expect(router.pathname()).toBe('/teacher/today/report/1');
  await act(async () => nav.back());
  await pass(6_000);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
  expect([joinReads().length, roomJoins().length]).toEqual([1, 0]);
});

test('the phone away or locked while the room opens: let in on return, by one join', async () => {
  opensIn(MINUTE);
  const router = await openLink('teacher', LINK);
  await notOpen();
  await act(async () => focusManager.setFocused(false));
  await pass(5 * MINUTE);
  expect([joinReads().length, roomJoins().length]).toEqual([1, 0]);
  await act(async () => focusManager.setFocused(true));
  expect(await screen.findByText(ROOM)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect([joinReads().length, roomJoins().length]).toEqual([2, 1]);
});

test('pressed a second time above the first: one join, and back from the room is the landing', async () => {
  opensIn(MINUTE);
  const router = await openLink('teacher', LINK);
  await notOpen();
  await aboveIt();
  await pass(5 * MINUTE);
  await act(async () => nav.push(LINK));
  expect(await screen.findByText(ROOM)).toBeTruthy();
  await pass(MINUTE);
  expect(roomJoins()).toHaveLength(1);
  await act(async () => nav.back());
  expect(router.pathname()).toBe('/teacher/today');
  await act(async () => nav.back());
  expect(router.pathname()).toBe('/teacher/today/report/1');
  await act(async () => nav.back());
  await pass(MINUTE);
  expect(router.pathname()).toBe('/teacher/today');
  expect(roomJoins()).toHaveLength(1);
});
