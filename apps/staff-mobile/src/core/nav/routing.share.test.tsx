import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserRole } from '@ab/catalog';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import * as Sharing from 'expo-sharing';
import { t, queryClient, pathKey } from '@ab/mobile-kit';
import { fullAccessMe } from '@/test/staff-me';
import { redirectSystemPath } from '../../../app/+native-intent';
import { mockCall } from '@ab/testing/mock-call';
import { shareApp } from './tests/share-app.fixture';

// docs/38: an Android share opens /share (+native-intent); the root layout's gate (a store here,
// so it can move) hands it to its tree's chooser in its chat group (stubs print base, mode, share).
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
const mockShare = { payloads: [] as object[] };
jest.mock('expo-sharing', () => ({
  getSharedPayloads: () => mockShare.payloads,
  clearSharedPayloads: jest.fn(() => {
    mockShare.payloads = [];
  }),
}));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
const mockMe = { answer: {} as object };
const mockTeacher = { id: 't1', display_name_ar: 'نور', tz: 'Africa/Cairo', students: [] };
const mockApi = mockCall();
mockApi.onRead(
  async ({ path }) =>
    ({ '/auth/me': mockMe.answer, '/teachers/me': mockTeacher })[path] ?? { total: 0 },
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
const moveGate = (gate: string) =>
  act(async () => {
    mockGate.now = gate;
    mockGate.seen.forEach((listener) => listener());
  });

async function open(gate: string, url: string) {
  mockGate.now = gate;
  mockMe.answer = gate === 'out' ? {} : fullAccessMe(gate as UserRole);
  queryClient.setQueryData(pathKey('/auth/me'), mockMe.answer);
  const pending = renderRouter(shareApp, { initialUrl: url });
  await pending;
  return { pathname: () => pending.getPathname(), segments: () => pending.getSegments() };
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockShare.payloads = [{ value: 'hello', shareType: 'text' }];
  queryClient.clear();
  await AsyncStorage.clear();
});

test('the share URL becomes /share (home once read); the Stripe return does not', () => {
  expect(redirectSystemPath({ path: 'ayatalbayan://expo-sharing', initial: true })).toBe('/share');
  const pay = 'ayatalbayan://pay-done?token=t&r=done';
  expect(redirectSystemPath({ path: pay, initial: false })).toBe(pay);
  mockShare.payloads = [];
  expect(redirectSystemPath({ path: 'ayatalbayan://expo-sharing', initial: false })).toBe('/');
});

test.each([
  {
    gate: 'admin',
    path: '/inbox/share',
    group: '(admin-chat)',
    text: 'chooser base= mode=admin items=1',
  },
  {
    gate: 'sales',
    path: '/sales/inbox/share',
    group: '(sales-chat)',
    text: 'chooser base=/sales mode=admin items=1',
  },
  {
    gate: 'teacher',
    path: '/teacher/chats/share',
    group: '(teacher-chat)',
    text: 'chooser base= mode=teacher items=1',
  },
])('$gate: /share replaces itself with $path in $group', async ({ gate, path, group, text }) => {
  const router = await open(gate, '/share');
  expect(await screen.findByText(text)).toBeTruthy();
  expect(router.pathname()).toBe(path);
  expect(router.segments()[0]).toBe(group);
});

test('the static share route outranks a lead (/inbox/[id]) and a teacher chat ([phone])', async () => {
  expect((await open('admin', '/inbox/share')).segments()[0]).toBe('(admin-chat)');
  expect(screen.queryByText('lead-detail')).toBeNull();
  await open('teacher', '/teacher/chats/share');
  expect(await screen.findByText('chooser base= mode=teacher items=1')).toBeTruthy();
});

test('booting, then the role: the share is kept (never dropped) and reaches the chooser', async () => {
  const router = await open('booting', '/share');
  expect(Sharing.clearSharedPayloads).not.toHaveBeenCalled();
  await moveGate('teacher');
  expect(await screen.findByText('chooser base= mode=teacher items=1')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/chats/share');
  expect(Sharing.clearSharedPayloads).not.toHaveBeenCalled();
});

test('the classroom assistant has no chats: the note, the share dropped', async () => {
  await open('assistant', '/share');
  expect(await screen.findByText(t.inbox.share.noChats)).toBeTruthy();
  expect(Sharing.clearSharedPayloads).toHaveBeenCalled();
});

test('signed out: the login, never a chooser', async () => {
  const router = await open('out', '/share');
  expect(await screen.findByText('login-screen')).toBeTruthy();
  expect(router.pathname()).toBe('/login');
});
