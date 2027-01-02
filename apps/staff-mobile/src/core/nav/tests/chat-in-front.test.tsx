import type { UserRole } from '@ab/catalog';
import { pathKey, queryClient } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { openPushed } from '@/core/nav/back-within';
import { fullAccessMe } from '@/test/staff-me';
import { chatApp } from './chat-app.fixture';

// A tapped message while its chat is in front, over the real root, tree and chat-group layouts.

jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('@ab/mobile-kit/push/registerPush', () => ({
  registerPush: jest.fn(async () => undefined),
}));
const mockGate = { role: 'teacher' };
const mockApi = mockCall();
mockApi.onRead(async () => ({ total: 0 }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-auth-gate', () => ({ useAuthGate: () => mockGate.role }));

async function open(role: UserRole, url: string) {
  mockGate.role = role;
  queryClient.clear();
  const teacher = { id: 't1', display_name_ar: 'أبرار', tz: 'Africa/Cairo', students: [] };
  queryClient.setQueryData(pathKey('/auth/me'), fullAccessMe(role));
  queryClient.setQueryData(pathKey('/teachers/me'), teacher);
  const app = renderRouter(chatApp, { initialUrl: url });
  await app;
  return () => app.getPathname();
}
const tapped = (href: string) => act(async () => openPushed(href));
const back = () => act(async () => router.back());

const threadOf = (phone: string) => `/inbox/thread/${encodeURIComponent(phone)}`;

test.each([
  {
    role: 'teacher',
    home: { url: '/teacher/today', label: 'teacher-today' },
    chats: { one: '/teacher/messages/s1', two: '/teacher/messages/s2' },
  },
  {
    role: 'sales',
    home: { url: '/sales/inbox', label: 'sales-inbox' },
    chats: { one: '/sales/students/channel/s1', two: '/sales/students/channel/s2' },
  },
  {
    role: 'admin',
    home: { url: '/', label: 'admin-today' },
    chats: { one: threadOf('+966552147730'), two: threadOf('+966552147731') },
  },
] as const)('$role: one copy of a chat, and one of each', async ({ role, home, chats }) => {
  const { one, two } = chats;
  const path = await open(role, home.url);
  await tapped(one);
  await tapped(one);
  expect(path()).toBe(decodeURIComponent(one));
  await tapped(two);
  expect(path()).toBe(decodeURIComponent(two));
  await back();
  expect(path()).toBe(decodeURIComponent(one));
  await back();
  expect(await screen.findByText(home.label)).toBeTruthy();
  expect(path()).toBe(home.url);
});

test('the course wizard of another student opens anew, never over the open form', async () => {
  const wizard = (id: string) => `/sales/inbox/sales-course?studentId=${id}`;
  await open('sales', '/sales/inbox');
  await tapped(wizard('s1'));
  await tapped(wizard('s2'));
  await back();
  expect(await screen.findByText('sales-course')).toBeTruthy();
  await back();
  expect(await screen.findByText('sales-inbox')).toBeTruthy();
});
