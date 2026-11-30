import AsyncStorage from '@react-native-async-storage/async-storage';
import { router as nav } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { UserRole } from '@ab/catalog';
import { queryClient, pathKey } from '@ab/mobile-kit';
import { fullAccessMe } from '@/test/staff-me';
import { type PushTree, routeIn } from '@/core/push/notification-route';
import { mockCall } from '@ab/testing/mock-call';
import { chatApp } from './tests/chat-app.fixture';

// The real root, tree and chat-group layouts with stub screens: each tree's chat is its own
// route group above the tabs (a full screen, react-native-screens#4132), behind its tree's gate,
// under the same URL.
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
// /auth/me holding every permission of its role: nothing hidden, so each tree opens on its first
// tab.
const mockMe = { answer: {} as object };
const mockTeacher = { id: 't1', display_name_ar: 'أبرار', tz: 'Africa/Cairo', students: [] };
const mockApi = mockCall();
mockApi.onRead(
  async ({ path }) =>
    ({ '/auth/me': mockMe.answer, '/teachers/me': mockTeacher })[path] ?? { total: 0 },
);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => ({
  useAuthGate: () => (globalThis as { gate?: string }).gate ?? 'out',
}));

const PHONE = '+966552147730';
const ENC = encodeURIComponent(PHONE);

async function open(gate: string, url: string) {
  (globalThis as { gate?: string }).gate = gate;
  mockMe.answer = fullAccessMe(gate as UserRole);
  // As verifyRole: /auth/me is cached before the gate opens.
  queryClient.setQueryData(pathKey('/auth/me'), mockMe.answer);
  const pending = renderRouter(chatApp, { initialUrl: url });
  await pending;
  return { pathname: () => pending.getPathname(), segments: () => pending.getSegments() };
}

// The persisted cache (AsyncStorage) would carry one test's /auth/me into the next.
beforeEach(async () => {
  jest.clearAllMocks();
  queryClient.clear();
  await AsyncStorage.clear();
});

test.each([
  { tree: 'admin', path: '/inbox/thread', group: '(admin-chat)', text: 'chat base= mode=admin' },
  {
    tree: 'sales',
    path: '/sales/inbox/thread',
    group: '(sales-chat)',
    text: 'chat base=/sales mode=admin',
  },
  {
    tree: 'teacher',
    path: '/teacher/chats',
    group: '(teacher-chat)',
    text: 'chat base= mode=teacher',
  },
])(
  '$tree: a message push opens $path/… in $group, a full screen with no tab bar',
  async ({ tree, path, group, text }) => {
    // The URL the push (and the bell, and every link) still builds: unchanged, so nothing
    // redirects.
    expect(routeIn(tree as PushTree, { kind: 'new_message', phone: PHONE })).toBe(`${path}/${ENC}`);
    const router = await open(tree, `${path}/${ENC}`);
    expect(await screen.findByText(text)).toBeTruthy();
    expect(router.pathname()).toBe(`${path}/${PHONE}`);
    expect(router.segments()[0]).toBe(group);
    expect(screen.queryAllByRole('button')).toHaveLength(0); // no tab host around the chat
  },
);

test.each([
  ['admin', '/sales/inbox/thread', /^\/$/],
  ['admin', '/teacher/chats', /^\/$/],
  ['sales', '/inbox/thread', /^\/sales/],
  ['sales', '/teacher/chats', /^\/sales/],
  ['teacher', '/inbox/thread', /^\/teacher/],
  ['teacher', '/sales/inbox/thread', /^\/teacher/],
  ['out', '/inbox/thread', /^\/login$/],
  ['out', '/sales/inbox/thread', /^\/login$/],
  ['out', '/teacher/chats', /^\/login$/],
])('%s opening %s/… never reaches another tree’s chat', async (gate, path, own) => {
  const router = await open(gate, `${path}/${ENC}`);
  expect(screen.queryByText(/^chat /)).toBeNull();
  expect(router.pathname()).toMatch(own);
});

// A tab route pushed from the chat group stacked a second tab host, so back landed on Today.
test.each([
  { tree: 'admin', file: '/inbox/student/s1', group: '(admin-chat)' },
  { tree: 'sales', file: '/sales/inbox/student/s1', group: '(sales-chat)' },
])(
  '$tree: the student file opened in a chat opens its screens inside $group; «رجوع» returns to the file',
  async ({ tree, file, group }) => {
    const router = await open(tree, file);
    await fireEvent.press(await screen.findByText('student-file'));
    expect(await screen.findByText('chat-attendance')).toBeTruthy();
    expect([router.pathname(), router.segments()[0]]).toEqual([`${file}/attendance`, group]);
    await act(async () => nav.back());
    expect(await screen.findByText('student-file')).toBeTruthy();
    expect(router.pathname()).toBe(file);
  },
);

// The teacher-family chat sat in the tabs, so the floating tab bar covered the send button.
test.each([
  { tree: 'admin', path: '/students/channel/s1', group: '(admin-chat)' },
  { tree: 'sales', path: '/sales/students/channel/s1', group: '(sales-chat)' },
  { tree: 'teacher', path: '/teacher/more/messages/s1', group: '(teacher-chat)' },
])(
  '$tree: the student chat $path opens in $group, a full screen with no tab bar',
  async ({ tree, path, group }) => {
    const router = await open(tree, path);
    expect(await screen.findByText(/^chat /)).toBeTruthy();
    expect([router.pathname(), router.segments()[0]]).toEqual([path, group]);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  },
);
