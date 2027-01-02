import {
  LESSON,
  mockAnswers,
  openLink,
  pass,
  pressAgain,
  resetLinks,
  roomJoins,
  TOKEN,
} from './link-harness.fixture';
import { ApiError } from '@ab/client-core';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';

// docs/72 Part 6: a good lesson link on a bad connection is never called old: it is tried again.

const L = t.appLinks;
const LINK = `/link/join/${TOKEN}`;
const ROOM = `room lesson ${LESSON}`;
const classroom = { where: 'classroom', lesson_id: LESSON, url: null };
const offline = () => Promise.reject(new TypeError('Network request failed'));
const down = () => Promise.reject(new ApiError(503));
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const answerRoom = mockAnswers.roomJoin;

beforeEach(async () => {
  await resetLinks();
  mockAnswers.join = () => classroom;
});

test.each([
  ['the read gets no answer', () => (mockAnswers.join = offline)],
  ['the room’s join gets a 503', () => (mockAnswers.roomJoin = down)],
])('%s: it says so, and trying again opens the room', async (_case, fail) => {
  fail();
  const router = await openLink('teacher', LINK);
  expect(await screen.findByText(L.lessonNotOpenedBody)).toBeTruthy();
  expect(screen.queryByText(L.invalidBody)).toBeNull();
  mockAnswers.join = () => classroom;
  mockAnswers.roomJoin = answerRoom;
  await press(t.mobile.retry);
  expect(await screen.findByText(ROOM)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
});

test('the same link pressed again after a failed join joins again, once', async () => {
  mockAnswers.roomJoin = down;
  await openLink('teacher', LINK);
  expect(await screen.findByText(L.lessonNotOpenedBody)).toBeTruthy();
  expect(roomJoins()).toHaveLength(1);
  mockAnswers.roomJoin = answerRoom;
  await pressAgain();
  expect(await screen.findByText(ROOM)).toBeTruthy();
  expect(roomJoins()).toHaveLength(2);
});

test('the api’s own refusal is still an old link, with nothing to try again', async () => {
  mockAnswers.roomJoin = () => Promise.reject(new ApiError(410, { code: 'join_closed' }));
  await openLink('teacher', LINK);
  expect(await screen.findByText(L.invalidBody)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
  await pass(6_000);
  expect(roomJoins()).toHaveLength(1);
});

test('while it waits for an answer: it says what is opening, with a way home', async () => {
  mockAnswers.join = () => new Promise(() => undefined);
  const router = await openLink('teacher', LINK);
  expect(await screen.findByText(L.openingLesson)).toBeTruthy();
  await press(L.home);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
});

test('left while the join was on its way: the room never opens over the landing', async () => {
  let answer: () => void = () => undefined;
  mockAnswers.roomJoin = () => new Promise((resolve) => (answer = () => resolve(answerRoom())));
  const router = await openLink('teacher', LINK);
  await waitFor(() => expect(roomJoins()).toHaveLength(1));
  await press(L.home);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  await act(async () => answer());
  await pass(1_000);
  expect(router.pathname()).toBe('/teacher/today');
  expect(screen.queryByText(ROOM)).toBeNull();
});
