import {
  invalid,
  joinReads,
  mockAnswers,
  mockApi,
  openLink,
  resetLinks,
} from './link-harness.fixture';
import type { UserRole } from '@ab/catalog';
import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { staffMeetingLinkPath } from '@ab/shared';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { staffLinkRedirect } from '@/core/links/staff-link-redirect';

// docs/72 Part 6: an invited staff member's meeting link opens the meeting's room in the app.

const MEETING = '33333333-3333-4333-8333-333333333333';
const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const LINK = staffLinkRedirect(`https://api.ayatalbayan.com${staffMeetingLinkPath(TOKEN)}`);
const PAGE = `https://app.ayatalbayan.com/m/${TOKEN}`;
const asked = () => mockApi.reads().filter((r) => r.path === `/meetings/by-link/${TOKEN}`);
const joins = () => mockApi.writes().filter((w) => w.path === `/meetings/${MEETING}/join`);
const refuse =
  (status: number, body: object = {}) =>
  () =>
    Promise.reject(new ApiError(status, body));

beforeEach(async () => {
  await resetLinks();
  mockAnswers.meeting = () => ({ id: MEETING });
});

const ROLES: readonly (readonly [UserRole, string])[] = [
  ['teacher', 'teacher-today'],
  ['assistant', 'assistant-lessons'],
  ['sales', 'sales-more'],
  ['admin', 'admin-today'],
];

test.each(ROLES)('%s: the meeting’s room, their own landing beneath', async (role, landing) => {
  const router = await openLink(role, LINK);
  expect(await screen.findByText(`room meeting ${MEETING}`)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/meeting/${MEETING}`);
  expect(joins()).toHaveLength(1);
  expect(joinReads()).toEqual([]);
  expect(openBrowserAsync).not.toHaveBeenCalled();
  await act(async () => nav.back());
  expect(await screen.findByText(landing)).toBeTruthy();
});

test('signed out: the meeting’s web page at once, which lets a guest in; the api is not asked', async () => {
  const router = await openLink('out', LINK);
  expect(await screen.findByText('login-screen')).toBeTruthy();
  expect(router.pathname()).toBe('/login');
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[PAGE]]);
  expect(asked()).toEqual([]);
});

test.each([
  ['an unknown or replaced link', 404],
  ['a login that may not see meetings', 403],
])('%s: the web page, which says so', async (_name, status) => {
  mockAnswers.meeting = refuse(status);
  const router = await openLink('teacher', LINK);
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(router.pathname()).toBe('/teacher/today');
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[PAGE]]);
  expect(joins()).toEqual([]);
});

test('no answer yet: the reader may leave for their landing', async () => {
  mockAnswers.meeting = () => new Promise(() => undefined);
  await openLink('teacher', LINK);
  expect(await screen.findByText(t.appLinks.openingMeeting)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test('a room that refuses (not open yet, over): the web page, which names the hour', async () => {
  const opens_at = '2026-11-06T11:45:00.000Z';
  mockAnswers.roomJoin = refuse(403, { code: 'join_not_open_yet', opens_at });
  await openLink('assistant', LINK);
  expect(await screen.findByText('assistant-lessons')).toBeTruthy();
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[PAGE]]);
});

test('no browser either: the invalid-link screen offers the web page, never the claimed link', async () => {
  mockAnswers.meeting = refuse(404);
  jest.mocked(openBrowserAsync).mockRejectedValueOnce(new Error('no browser'));
  await openLink('teacher', LINK);
  expect(await invalid()).toBeTruthy();
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[PAGE]]);
});

test('a token of another shape is no meeting and reaches no api', async () => {
  await openLink('sales', `/link/join/${TOKEN}a.meeting`);
  expect(await invalid()).toBeTruthy();
  expect(mockApi.reads().filter((r) => r.path.startsWith('/meetings/'))).toEqual([]);
});
