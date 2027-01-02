import { mockAnswers, openLink, pass, pressAgain, resetLinks } from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { act, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import {
  linkOf,
  MEETING,
  MEETING_ROOM,
  meetingJoins,
  notOpenYet,
  PERSONAL,
  routeOf,
} from './meeting-link.fixture';
import { catchLinks, pressLink } from './warm-link.fixture';

// docs/72 Part 6: another screen of the app uses a meeting's link screen up, as it does a lesson's.

const MINUTE = 60_000;
const answerRoom = mockAnswers.roomJoin;
const [notYet = ''] = t.meetings.internal.refusal.notOpenAt.split('{when}');
const back = () => act(async () => nav.back());

beforeEach(async () => {
  await resetLinks();
  catchLinks();
  mockAnswers.meeting = () => ({ id: MEETING });
});

test.each([
  { by: 'a personal token', role: 'teacher', key: PERSONAL, landing: 'teacher-today' },
  { by: 'the meeting’s id', role: 'assistant', key: MEETING, landing: 'assistant-lessons' },
] as const)('by $by, $role: leaving the room above it is the landing', async (press) => {
  const { role, key, landing } = press;
  mockAnswers.roomJoin = notOpenYet;
  await openLink(role, routeOf(key));
  expect(await screen.findByText(new RegExp(`^${notYet}`))).toBeTruthy();
  await pressLink(`ayatalbayan://room/meeting/${MEETING}`);
  expect(await screen.findByText(MEETING_ROOM)).toBeTruthy();
  mockAnswers.roomJoin = answerRoom;
  await pass(MINUTE);
  await pressAgain();
  await back();
  await pass(MINUTE);
  await pressAgain();
  expect(await screen.findByText(landing)).toBeTruthy();
  expect(screen.queryByText(MEETING_ROOM)).toBeNull();
  expect(meetingJoins()).toHaveLength(1);
  expect(openBrowserAsync).not.toHaveBeenCalled();
});

test('another link over one that is not open yet: back leads past it, to the landing', async () => {
  mockAnswers.roomJoin = notOpenYet;
  const router = await openLink('teacher', routeOf(PERSONAL));
  expect(await screen.findByText(new RegExp(`^${notYet}`))).toBeTruthy();
  mockAnswers.roomJoin = answerRoom;
  await pressLink(linkOf(MEETING));
  expect(await screen.findByText(MEETING_ROOM)).toBeTruthy();
  await back();
  await back();
  await pass(MINUTE);
  expect(router.pathname()).toBe('/teacher/today');
  expect(meetingJoins()).toHaveLength(2);
});
