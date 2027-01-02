import { mockAnswers, openLink, pass, pressAgain, resetLinks } from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { fireEvent, screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import {
  MEETING,
  MEETING_ROOM,
  meetingJoins,
  noNetwork,
  PERSONAL,
  refuse,
  routeOf,
} from './meeting-link.fixture';

// docs/72 Part 6: a meeting nobody answered about is tried again in the app, as a lesson is. Its
// web page is for the api's own refusals, and needs the same connection.

const L = t.appLinks;
const answerRoom = mockAnswers.roomJoin;
const meeting = () => ({ id: MEETING });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const down = refuse(503);

beforeEach(async () => {
  await resetLinks();
  mockAnswers.meeting = meeting;
});

const CASES = [
  { what: 'the join, by id, has no connection', key: MEETING, join: noNetwork, read: meeting },
  { what: 'the join, by id, gets a 503', key: MEETING, join: down, read: meeting },
  { what: 'the join, by token, gets a 503', key: PERSONAL, join: down, read: meeting },
  { what: 'the link’s read has no connection', key: PERSONAL, join: answerRoom, read: noNetwork },
  { what: 'the link’s read gets a 503', key: PERSONAL, join: answerRoom, read: down },
];

test.each(CASES)('$what: it says so, and trying again enters', async ({ key, join, read }) => {
  mockAnswers.roomJoin = join;
  mockAnswers.meeting = read;
  const router = await openLink('teacher', routeOf(key));
  expect(await screen.findByText(L.meetingNotOpenedBody)).toBeTruthy();
  expect(router.pathname()).toBe(routeOf(key));
  expect(openBrowserAsync).not.toHaveBeenCalled();
  mockAnswers.roomJoin = answerRoom;
  mockAnswers.meeting = meeting;
  await press(t.mobile.retry);
  expect(await screen.findByText(MEETING_ROOM)).toBeTruthy();
  expect(router.pathname()).toBe(`/room/meeting/${MEETING}`);
});

test('back in the app with a connection again: the meeting opens without a press', async () => {
  mockAnswers.roomJoin = noNetwork;
  await openLink('teacher', routeOf(MEETING));
  expect(await screen.findByText(L.meetingNotOpenedBody)).toBeTruthy();
  await pass(1_000);
  mockAnswers.roomJoin = answerRoom;
  await pressAgain();
  expect(await screen.findByText(MEETING_ROOM)).toBeTruthy();
  expect(meetingJoins()).toHaveLength(2);
});

test('the browser is still offered: the meeting’s web page, never the claimed link', async () => {
  mockAnswers.roomJoin = noNetwork;
  await openLink('teacher', routeOf(MEETING));
  await press(L.openInBrowser);
  const page = `https://app.ayatalbayan.com/meeting/${MEETING}`;
  expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([[page]]);
});
