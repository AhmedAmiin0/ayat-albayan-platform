import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserRole } from '@ab/catalog';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { queryClient, pathKey } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { fullAccessMe } from '@/test/staff-me';
import { linkApp } from './link-app.fixture';

// Import this file first in a link test: its jest.mock calls must run before any app module loads.
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({})) }));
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
  join: (): unknown => null,
  roomJoin: (): unknown => ROOM_JOIN,
};
export const mockApi = mockCall();
mockApi.onRead(async ({ path }) =>
  path.startsWith('/teacher/join-links/')
    ? mockAnswers.join()
    : ({ '/auth/me': mockAnswers.me, '/settings/public': mockAnswers.settings }[path] ?? {
        total: 0,
      }),
);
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

export const moveGate = (role: UserRole) =>
  act(async () => {
    signIn(role);
    mockGate.now = role;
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

export async function resetLinks(): Promise<void> {
  jest.clearAllMocks();
  mockApi.clear();
  queryClient.clear();
  await AsyncStorage.clear();
  mockNative.module = {};
  mockAnswers.settings = {};
  mockAnswers.join = () => null;
  mockAnswers.roomJoin = () => ROOM_JOIN;
}

export const joinReads = () =>
  mockApi.reads().filter((read) => read.path.startsWith('/teacher/join-links/'));
export const invalid = () => screen.findByTestId('invalid-link-screen');
