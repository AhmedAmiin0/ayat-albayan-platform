import {
  invalid,
  joinReads,
  LESSON,
  mockAnswers,
  mockApi,
  openLink,
  resetLinks,
  TOKEN,
} from './link-harness.fixture';
import { ApiError, teacherJoinKeys } from '@ab/client-core';
import { act, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { Linking } from 'react-native';
import { queryClient } from '@ab/mobile-kit';

const CLASSROOM = { where: 'classroom', lesson_id: LESSON, url: null };
const roomJoins = () => mockApi.writes().filter((w) => w.path === `/lessons/${LESSON}/room/join`);

beforeEach(async () => {
  await resetLinks();
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

test('a classroom join link joins the room above the teacher landing, so back has a home', async () => {
  mockAnswers.join = () => CLASSROOM;
  const router = await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText(`room lesson ${LESSON}`)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
  expect(roomJoins()).toHaveLength(1);
  expect(nav.canGoBack()).toBe(true);
  await act(async () => nav.back());
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
});

test('rooms in the app switched off: the web room in the browser, the landing beneath', async () => {
  mockAnswers.join = () => CLASSROOM;
  mockAnswers.settings = { meetings_in_app: false };
  const router = await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
  expect(Linking.openURL).toHaveBeenCalledWith(`https://app.ayatalbayan.com/classroom/${LESSON}`);
});

test('a room join the API refuses (410 join closed) shows the invalid-link screen', async () => {
  mockAnswers.join = () => CLASSROOM;
  mockAnswers.roomJoin = () => Promise.reject(new ApiError(410, { code: 'join_closed' }));
  const router = await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
  expect(router.pathname()).toBe(`/link/join/${TOKEN}`);
});

test('a cached answer never opens a room: only a fresh one does', async () => {
  queryClient.setQueryData(teacherJoinKeys.of({ token: TOKEN }), CLASSROOM);
  mockAnswers.join = () => Promise.reject(new ApiError(404));
  await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
  expect(roomJoins()).toEqual([]);
  expect(screen.queryByText(`room lesson ${LESSON}`)).toBeNull();
});

test('an external join link opens its meeting in a browser tab, home beneath', async () => {
  const url = 'https://zoom.us/j/123';
  mockAnswers.join = () => ({ where: 'external', lesson_id: LESSON, url });
  const router = await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
  expect(openBrowserAsync).toHaveBeenCalledTimes(1);
  expect(openBrowserAsync).toHaveBeenCalledWith(url);
});

test('a meeting tab that cannot open shows the invalid-link screen for that meeting', async () => {
  const url = 'https://zoom.us/j/123';
  mockAnswers.join = () => ({ where: 'external', lesson_id: LESSON, url });
  jest.mocked(openBrowserAsync).mockRejectedValueOnce(new Error('no browser'));
  await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
  expect(screen.queryByText('teacher-today')).toBeNull();
});

test('a join token the API refuses (404) shows the invalid-link screen', async () => {
  mockAnswers.join = () => Promise.reject(new ApiError(404));
  await openLink('teacher', `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
});

test('a malformed join token never reaches the API', async () => {
  await openLink('teacher', '/link/join/-');
  expect(await invalid()).toBeTruthy();
  expect(joinReads()).toEqual([]);
});
