import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserRole } from '@ab/catalog';
import { setViewerPersonTz } from '@ab/client-core';
import { focusManager } from '@tanstack/react-query';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { queryClient, pathKey } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { fullAccessMe } from '@/test/staff-me';
import { linkApp } from './link-app.fixture';

// Import this file first in a link test: its jest.mock calls must run before any app module loads.
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-web-browser', () => ({
  ...jest.requireActual('expo-web-browser'),
  openBrowserAsync: jest.fn(async () => ({})),
}));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
const ROOM_JOIN = { url: 'wss://lk', token: 'tok', room: 'lesson-x', role: 'teacher' };
export const mockSignOut = jest.fn(async () => undefined);
jest.mock('@ab/mobile-kit/lib/session/sign-out', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/session/sign-out'),
  signOutDevice: () => mockSignOut(),
}));
export const mockAnswers = {
  me: {} as object,
  settings: {} as object,
  join: (_path: string): unknown => null,
  meeting: (): unknown => null,
  roomJoin: (): unknown => ROOM_JOIN,
};
export const mockApi = mockCall();
/** The two reads a link makes, by the start of their address. */
const mockLinkRead = (path: string) =>
  [
    { at: '/teacher/join-links/', answer: () => mockAnswers.join(path) },
    { at: '/meetings/by-link/', answer: () => mockAnswers.meeting() },
  ].find(({ at }) => path.startsWith(at));
mockApi.onRead(async ({ path }) => {
  const pages: Record<string, object> = {
    '/auth/me': mockAnswers.me,
    '/settings/public': mockAnswers.settings,
  };
  return mockLinkRead(path)?.answer() ?? pages[path] ?? { total: 0 };
});
mockApi.onWrite(async () => mockAnswers.roomJoin());
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
/** The LiveKit native module: an object when this binary carries it, null for an older one. */
const mockNative: { module: object | null } = { module: {} };
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  liveKitNative: async () => mockNative.module,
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

export const LESSON = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
export const TOKEN = 'aaaaaaaaaa.bbbb';

const signIn = (role: UserRole) => {
  mockAnswers.me = fullAccessMe(role);
  queryClient.setQueryData(pathKey('/auth/me'), mockAnswers.me);
};

/** A sign-in as the gate does it: its own role check seeds what it learns, then the tree opens. */
export const moveGate = (role: UserRole, own: object = {}) =>
  act(async () => {
    mockAnswers.me = { ...fullAccessMe(role), ...own };
    const { verifyRole } = jest.requireActual('@ab/mobile-kit/auth/verify-role');
    mockGate.now = await verifyRole({ access_token: '' });
    mockGate.seen.forEach((listener) => listener());
  });

export async function openLink(gate: 'out' | UserRole, url: string) {
  mockGate.now = gate;
  mockAnswers.me = {};
  queryClient.setQueryData(pathKey('/auth/me'), {});
  if (gate !== 'out') signIn(gate);
  const pending = renderRouter(linkApp, { initialUrl: url });
  await pending;
  return {
    pathname: () => pending.getPathname(),
    search: () => pending.getSearchParams(),
  };
}

/** The app leaves the front and returns, as when the same link is pressed again in WhatsApp. */
export async function pressAgain(): Promise<void> {
  await act(async () => focusManager.setFocused(false));
  await act(async () => focusManager.setFocused(true));
}

/** The clock moves on with the app in front; timers that fall due on the way fire. */
export const pass = (ms: number) => act(async () => jest.advanceTimersByTimeAsync(ms));

export async function resetLinks(): Promise<void> {
  jest.clearAllMocks();
  mockApi.clear();
  queryClient.clear();
  setViewerPersonTz(null);
  focusManager.setFocused(undefined);
  await AsyncStorage.clear();
  mockNative.module = {};
  mockAnswers.settings = {};
  mockAnswers.join = () => null;
  mockAnswers.meeting = () => null;
  mockAnswers.roomJoin = () => ROOM_JOIN;
}

export const joinReads = () =>
  mockApi.reads().filter((read) => read.path.startsWith('/teacher/join-links/'));
export const roomJoins = () =>
  mockApi.writes().filter((write) => write.path === `/lessons/${LESSON}/room/join`);
export const invalid = () => screen.findByTestId('invalid-link-screen');
