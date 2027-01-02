import {
  mockAnswers,
  mockApi,
  openLink,
  pass,
  pressAgain,
  resetLinks,
} from './link-harness.fixture';
import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { staffMeetingLinkPath } from '@ab/shared';
import { act, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { staffLinkRedirect } from '@/core/links/staff-link-redirect';
import { catchLinks, pressLink } from './warm-link.fixture';

// docs/72 Part 6: another screen of the app uses a meeting's link screen up, as it does a lesson's.

const MINUTE = 60_000;
const MEETING = '33333333-3333-4333-8333-333333333333';
const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const linkOf = (key: string) => `https://api.ayatalbayan.com${staffMeetingLinkPath(key)}`;
const ROOM = `room meeting ${MEETING}`;
const answerRoom = mockAnswers.roomJoin;
const joins = () => mockApi.writes().filter((w) => w.path === `/meetings/${MEETING}/join`);
const early = () =>
  Promise.reject(
    new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-11-06T11:45:00.000Z' }),
  );
const [notYet = ''] = t.meetings.internal.refusal.notOpenAt.split('{when}');
const back = () => act(async () => nav.back());

beforeEach(async () => {
  await resetLinks();
  catchLinks();
  mockAnswers.meeting = () => ({ id: MEETING });
});

test.each([
  { by: 'a personal token', role: 'teacher', key: TOKEN, landing: 'teacher-today' },
  { by: 'the meeting’s id', role: 'assistant', key: MEETING, landing: 'assistant-lessons' },
] as const)('by $by, $role: leaving the room above it is the landing', async (press) => {
  const { role, key, landing } = press;
  mockAnswers.roomJoin = early;
  await openLink(role, staffLinkRedirect(linkOf(key)));
  expect(await screen.findByText(new RegExp(`^${notYet}`))).toBeTruthy();
  await pressLink(`ayatalbayan://room/meeting/${MEETING}`);
  expect(await screen.findByText(ROOM)).toBeTruthy();
  mockAnswers.roomJoin = answerRoom;
  await pass(MINUTE);
  await pressAgain();
  await back();
  await pass(MINUTE);
  await pressAgain();
  expect(await screen.findByText(landing)).toBeTruthy();
  expect(screen.queryByText(ROOM)).toBeNull();
  expect(joins()).toHaveLength(1);
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test('another link over one that is not open yet: back leads past it, to the landing', async () => {
  mockAnswers.roomJoin = early;
  const router = await openLink('teacher', staffLinkRedirect(linkOf(TOKEN)));
  expect(await screen.findByText(new RegExp(`^${notYet}`))).toBeTruthy();
  mockAnswers.roomJoin = answerRoom;
  await pressLink(linkOf(MEETING));
  expect(await screen.findByText(ROOM)).toBeTruthy();
  await back();
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe('/teacher/today');
  expect(joins()).toHaveLength(2);
});
