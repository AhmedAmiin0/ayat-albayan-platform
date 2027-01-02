import {
  joinReads,
  mockAnswers,
  mockApi,
  moveGate,
  openLink,
  pass,
  resetLinks,
} from './link-harness.fixture';
import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { staffMeetingLinkPath } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import { staffLinkRedirect } from '@/core/links/staff-link-redirect';

// docs/72 Part 6: the link of a teacher picked from the staff names the meeting by its id, one
// invited by number holds a personal token; both enter the same room.

const MEETING = '33333333-3333-4333-8333-333333333333';
const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const routeOf = (key: string) =>
  staffLinkRedirect(`https://api.ayatalbayan.com${staffMeetingLinkPath(key)}`);
const LINK = routeOf(TOKEN);
const OWN_LINK = routeOf(MEETING);
const ROOM = `room meeting ${MEETING}`;
const asked = () => mockApi.reads().filter((r) => r.path.startsWith('/meetings/by-link/'));
const joins = () => mockApi.writes().filter((w) => w.path === `/meetings/${MEETING}/join`);
const refuse =
  (status: number, body: object = {}) =>
  () =>
    Promise.reject(new ApiError(status, body));
const answerRoom = mockAnswers.roomJoin;

beforeEach(async () => {
  await resetLinks();
  mockAnswers.meeting = () => ({ id: MEETING });
});

describe('the link of a teacher picked from the staff, which names the meeting alone', () => {
  test('its room at once, with nothing to look up', async () => {
    const router = await openLink('teacher', OWN_LINK);
    expect(await screen.findByText(ROOM)).toBeTruthy();
    expect(router.pathname()).toBe(`/room/meeting/${MEETING}`);
    expect([asked().length, joins().length, joinReads().length]).toEqual([0, 1, 0]);
  });

  test('signed out: the app’s own sign-in, then the room', async () => {
    await openLink('out', OWN_LINK);
    expect(await screen.findByText(t.auth.loginTitle)).toBeTruthy();
    expect(joins()).toEqual([]);
    expect(openBrowserAsync).not.toHaveBeenCalled();
    await moveGate('teacher');
    expect(await screen.findByText(ROOM)).toBeTruthy();
  });

  test.each([
    ['a login that may not enter', 403],
    ['a meeting that is gone', 404],
  ])('%s: the staff web’s own page of it, which says so', async (_who, status) => {
    mockAnswers.roomJoin = refuse(status);
    await openLink('teacher', OWN_LINK);
    expect(await screen.findByText('teacher-today')).toBeTruthy();
    const page = `https://app.ayatalbayan.com/meeting/${MEETING}`;
    expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[page]]);
  });
});

test.each([
  ['a personal token', LINK],
  ['the meeting’s id', OWN_LINK],
])('not open yet, by %s: the hour in the app, and trying again enters', async (_by, link) => {
  const opens_at = '2026-11-06T11:45:00.000Z';
  mockAnswers.roomJoin = refuse(403, { code: 'join_not_open_yet', opens_at });
  await openLink('teacher', link);
  const [before = ''] = t.meetings.internal.refusal.notOpenAt.split('{when}');
  expect(await screen.findByText(new RegExp(`^${before}`))).toHaveTextContent(/ 6 .*45/);
  expect(openBrowserAsync).not.toHaveBeenCalled();
  mockAnswers.roomJoin = answerRoom;
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText(ROOM)).toBeTruthy();
});

test('over: it says so in the app, with the way home and nothing to try again', async () => {
  mockAnswers.roomJoin = refuse(410, { code: 'meeting_ended' });
  await openLink('teacher', OWN_LINK);
  expect(await screen.findByText(t.classroom.error.meeting_ended)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
  expect(openBrowserAsync).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText('teacher-today')).toBeTruthy();
});

test('left while the join was on its way: the meeting never opens over the landing', async () => {
  let answer: () => void = () => undefined;
  mockAnswers.roomJoin = () => new Promise((resolve) => (answer = () => resolve(answerRoom())));
  const router = await openLink('teacher', LINK);
  await waitFor(() => expect(joins()).toHaveLength(1));
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.home }));
  expect(await screen.findByText('teacher-today')).toBeTruthy();
  await act(async () => answer());
  await pass(1_000);
  expect(router.pathname()).toBe('/teacher/today');
  expect(openBrowserAsync).not.toHaveBeenCalled();
});
