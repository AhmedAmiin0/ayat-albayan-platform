import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserRole } from '@ab/catalog';
import { ApiError } from '@ab/client-core';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import { t, queryClient, pathKey } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { fullAccessMe } from '@/test/staff-me';
import { linkApp } from './link-app.fixture';

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({})) }));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
const LESSON = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const TOKEN = 'abcDEF1234.sig-9';
const mockAnswers = { me: {} as object, join: (): unknown => null };
const mockApi = mockCall();
mockApi.onRead(async ({ path }) =>
  path.startsWith('/teacher/join-links/')
    ? mockAnswers.join()
    : ({ '/auth/me': mockAnswers.me }[path] ?? { total: 0 }),
);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockGate = { now: 'out', seen: new Set<() => void>() };
const mockWatch = (listener: () => void) => {
  mockGate.seen.add(listener);
  return () => mockGate.seen.delete(listener);
};
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => ({
  ...jest.requireActual('@ab/mobile-kit/auth/use-auth-gate'),
  useAuthGate: () =>
    jest.requireActual('react').useSyncExternalStore(mockWatch, () => mockGate.now),
}));

const signIn = (role: UserRole) => {
  mockAnswers.me = fullAccessMe(role);
  queryClient.setQueryData(pathKey('/auth/me'), mockAnswers.me);
};
const moveGate = (role: UserRole) =>
  act(async () => {
    signIn(role);
    mockGate.now = role;
    mockGate.seen.forEach((listener) => listener());
  });

async function open(gate: 'out' | UserRole, url: string) {
  mockGate.now = gate;
  mockAnswers.me = {};
  queryClient.setQueryData(pathKey('/auth/me'), {});
  if (gate !== 'out') signIn(gate);
  const pending = renderRouter(linkApp, { initialUrl: url });
  await pending;
  return { pathname: () => pending.getPathname() };
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockApi.clear();
  queryClient.clear();
  await AsyncStorage.clear();
  mockAnswers.join = () => null;
});

const joinReads = () =>
  mockApi.reads().filter((read) => read.path.startsWith('/teacher/join-links/'));
const invalid = () => screen.findByTestId('invalid-link-screen');

test('a teacher report link opens the report form, replacing the link route', async () => {
  const router = await open('teacher', `/link/teacher-report/${LESSON}`);
  expect(await screen.findByText(`report-form ${LESSON}`)).toBeTruthy();
  expect(router.pathname()).toBe(`/teacher/today/report/${LESSON}`);
});

test('an old signed-token report link shows the invalid-link screen, signed in or not', async () => {
  await open('teacher', '/link/teacher-report/abc.def');
  expect(await invalid()).toBeTruthy();
  await open('out', '/link/teacher-report/abc.def');
  expect(await invalid()).toBeTruthy();
});

test('the browser tab opens the report link as it was sent', async () => {
  await open('teacher', '/link/teacher-report/abc.def');
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.openInBrowser }));
  expect(openBrowserAsync).toHaveBeenCalledWith(
    'https://app.ayatalbayan.com/teacher-report/abc.def',
  );
});

test('signed out: the sign-in shows, then the report form once the gate moves', async () => {
  const router = await open('out', `/link/teacher-report/${LESSON}`);
  expect(await screen.findByText(t.auth.loginTitle)).toBeTruthy();
  expect(router.pathname()).toBe(`/link/teacher-report/${LESSON}`);
  await moveGate('teacher');
  expect(await screen.findByText(`report-form ${LESSON}`)).toBeTruthy();
  expect(screen.queryByText('login-screen')).toBeNull();
});

test.each(['admin', 'sales'] as const)('%s opening a teacher link gets the browser', async (r) => {
  await open(r, `/link/teacher-report/${LESSON}`);
  expect(await invalid()).toBeTruthy();
  await open(r, `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
  expect(joinReads()).toEqual([]);
});

test('a classroom join link opens the lesson room in place of the link route', async () => {
  mockAnswers.join = () => ({ where: 'classroom', lesson_id: LESSON, url: null });
  const router = await open('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText(`room lesson ${LESSON}`)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/lesson/${LESSON}`);
});

test('an external join link opens its meeting in a browser tab, home beneath', async () => {
  const url = 'https://zoom.us/j/123';
  mockAnswers.join = () => ({ where: 'external', lesson_id: LESSON, url });
  const router = await open('teacher', `/link/join/${TOKEN}`);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
  expect(openBrowserAsync).toHaveBeenCalledTimes(1);
  expect(openBrowserAsync).toHaveBeenCalledWith(url);
});

test('a join token the API refuses (404) shows the invalid-link screen', async () => {
  mockAnswers.join = () => Promise.reject(new ApiError(404));
  await open('teacher', `/link/join/${TOKEN}`);
  expect(await invalid()).toBeTruthy();
});

test('a malformed join token never reaches the API', async () => {
  await open('teacher', '/link/join/-');
  expect(await invalid()).toBeTruthy();
  expect(joinReads()).toEqual([]);
});

test.each([
  ['teacher', 'teacher-today'],
  ['admin', 'admin-today'],
] as const)('the home button takes a %s to that tree’s own landing', async (role, home) => {
  await open(role, '/link/teacher-report/abc.def');
  await fireEvent.press(await screen.findByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText(home)).toBeTruthy();
});
