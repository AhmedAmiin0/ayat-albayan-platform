import {
  joinReads,
  LESSON,
  mockAnswers,
  openLink,
  pass,
  resetLinks,
  roomJoins,
  TOKEN,
} from './link-harness.fixture';
import { ApiError, currentServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { screen } from 'expo-router/testing-library';

// docs/72 Part 6: a lesson's waiting screen has promised that entry starts by itself, so a read
// nobody answers as the room opens does not end the wait; the api's refusal does.

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const L = t.appLinks;
const classroom = { where: 'classroom', lesson_id: LESSON, url: null };
const url = `https://app.ayatalbayan.com/classroom/${LESSON}`;
const fail = (error: Error) => () => Promise.reject(error);
const down = fail(new ApiError(503));
const offline = fail(new TypeError('Network request failed'));

/** On the waiting screen of a lesson whose room opens a minute after the press. */
async function wait() {
  const opens_at = new Date(currentServerNow().getTime() + MINUTE).toISOString();
  mockAnswers.join = () => ({ ...classroom, where: 'external', url, opens_at });
  const router = await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText(L.lessonWait)).toBeTruthy();
  return router;
}

beforeEach(resetLinks);

test.each([
  ['a 503', down],
  ['no connection', offline],
])('%s as the room opens: still waiting, then let in by itself, by one join', async (_, lost) => {
  const router = await wait();
  mockAnswers.join = lost;
  await pass(65 * SECOND);
  expect(joinReads()).toHaveLength(2);
  expect(screen.getByText(L.lessonWait)).toBeTruthy();
  expect(screen.queryByText(L.lessonNotOpenedBody)).toBeNull();
  mockAnswers.join = () => classroom;
  await pass(15 * SECOND);
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect([joinReads().length, roomJoins().length]).toEqual([3, 1]);
});

test('nobody answers for a while: it says so, asks no more by itself, and offers to try', async () => {
  await wait();
  mockAnswers.join = down;
  await pass(10 * MINUTE);
  expect(joinReads()).toHaveLength(7);
  expect(screen.getByText(L.lessonNotOpenedBody)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByText(L.lessonWait)).toBeNull();
});

test('refused as the room opens (cancelled meanwhile): an old link at once, asked no more', async () => {
  await wait();
  mockAnswers.join = fail(new ApiError(404));
  await pass(10 * MINUTE);
  expect(joinReads()).toHaveLength(2);
  expect(screen.getByText(L.invalidBody)).toBeTruthy();
  expect(roomJoins()).toEqual([]);
});
