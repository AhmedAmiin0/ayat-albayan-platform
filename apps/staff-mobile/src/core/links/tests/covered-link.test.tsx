import {
  joinReads,
  LESSON,
  mockAnswers,
  mockApi,
  moveGate,
  openLink,
  pass,
  resetLinks,
  TOKEN,
} from './link-harness.fixture';
import { ApiError, currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { act, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { catchLinks, pressLink } from './warm-link.fixture';

// docs/72 Part 6: a lesson's link screen that another screen of the app has covered is used up:
// uncovered, it is the landing, and it neither joins, nor reads, nor calls its link old.

const MINUTE = 60_000;
const OTHER = '11111111-1111-4111-8111-111111111111';
const LINK = `/link/join/${TOKEN}`;
const BUTTON_TOKEN = 'bbbbbbbbbb.cccc';
const BUTTON = `https://api.ayatalbayan.com/join/${BUTTON_TOKEN}`;
const LANDING = '/teacher/today';
const roomOf = (id: string) => `room lesson ${id}`;
const classroom = (id: string) => ({ where: 'classroom', lesson_id: id, url: null });
const joins = () => mockApi.writes().map((write) => write.path);
const joinOf = (id: string) => `/lessons/${id}/room/join`;
const back = () => act(async () => nav.back());
const opensIn = (ms: number) => {
  const opens = currentServerNow().getTime() + ms;
  const url = `https://app.ayatalbayan.com/classroom/${LESSON}`;
  const opens_at = new Date(opens).toISOString();
  const early = { where: 'external', lesson_id: LESSON, url, opens_at };
  mockAnswers.join = () => (currentServerNow().getTime() < opens ? early : classroom(LESSON));
};
const waiting = async () => {
  opensIn(60 * MINUTE);
  const router = await openLink('teacher', LINK);
  expect(await screen.findByText(/^لم تُفتح الحلقة بعد/)).toBeTruthy();
  return router;
};

beforeEach(async () => {
  await resetLinks();
  catchLinks();
});

test.each([
  ['during the lesson', () => classroom(LESSON)],
  ['after its end', () => Promise.reject(new ApiError(404))],
])('the call answered above it: leaving the room %s is the landing', async (_when, answer) => {
  const router = await waiting();
  await pressLink(`ayatalbayan://room/lesson/${LESSON}`);
  expect(await screen.findByText(roomOf(LESSON))).toBeTruthy();
  await pass(61 * MINUTE);
  mockAnswers.join = answer;
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe(LANDING);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(screen.queryByText(t.appLinks.invalidBody)).toBeNull();
  expect(joins()).toEqual([]);
});

test('a room that opened early, entered from a chat above it: leaving both is the landing', async () => {
  const router = await waiting();
  await act(async () => nav.push('/teacher/today/report/1'));
  mockAnswers.join = () => classroom(LESSON);
  await act(async () => nav.push(`/room/lesson/${LESSON}`));
  expect(await screen.findByText(roomOf(LESSON))).toBeTruthy();
  await back();
  expect(router.pathname()).toBe('/teacher/today/report/1');
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe(LANDING);
  expect([joinReads().length, joins()]).toEqual([1, []]);
});

test('the text’s link, then the button of the same message: the room opens once', async () => {
  const router = await waiting();
  await pressLink(BUTTON);
  await pass(61 * MINUTE);
  expect(await screen.findByText(roomOf(LESSON))).toBeTruthy();
  await back();
  expect(router.pathname()).toBe(LANDING);
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe(LANDING);
  expect(joins()).toEqual([joinOf(LESSON)]);
});

test('another lesson’s link over this one’s join: only the other lesson opens', async () => {
  let answer: () => void = () => undefined;
  const answerRoom = mockAnswers.roomJoin;
  mockAnswers.join = (path) => classroom(path.endsWith(BUTTON_TOKEN) ? OTHER : LESSON);
  mockAnswers.roomJoin = () => new Promise((done) => (answer = () => done(answerRoom())));
  const router = await openLink('teacher', LINK);
  await pass(1_000);
  expect(joins()).toEqual([joinOf(LESSON)]);
  mockAnswers.roomJoin = answerRoom;
  await pressLink(BUTTON);
  expect(await screen.findByText(roomOf(OTHER))).toBeTruthy();
  await act(async () => answer());
  await back();
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe(LANDING);
  expect(joins()).toEqual([joinOf(LESSON), joinOf(OTHER)]);
});

test('a Google Meet lesson answered under another screen: no tab then, and none after', async () => {
  let answer: () => void = () => undefined;
  const meet = { where: 'external', lesson_id: LESSON, url: 'https://meet.google.com/abc' };
  mockAnswers.join = () => new Promise((done) => (answer = () => done(meet)));
  const router = await openLink('teacher', LINK);
  await act(async () => nav.push('/teacher/today/report/1'));
  await act(async () => answer());
  await pass(1_000);
  expect(joinReads()).toHaveLength(1);
  expect(router.pathname()).toBe('/teacher/today/report/1');
  expect(openBrowserAsync).not.toHaveBeenCalled();
  await back();
  await pass(1_000);
  expect(router.pathname()).toBe(LANDING);
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test.each([
  ['the phone’s zone', 'Asia/Riyadh'],
  ['a zone of their own', 'Africa/Cairo'],
])(
  'a teacher in %s signing in on the link’s screen covers nothing: the lesson opens',
  async (_whose, tz) => {
    mockAnswers.join = () => classroom(LESSON);
    const router = await openLink('out', '/login');
    await pressLink(BUTTON);
    expect(await screen.findByText(t.auth.loginTitle)).toBeTruthy();
    await moveGate('teacher', { tz });
    expect(await screen.findByText(roomOf(LESSON))).toBeTruthy();
    expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
    expect(joins()).toEqual([joinOf(LESSON)]);
  },
);
