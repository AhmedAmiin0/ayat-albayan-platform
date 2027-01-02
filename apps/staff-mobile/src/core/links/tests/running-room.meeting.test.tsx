import { mockAnswers, pass, resetLinks, TOKEN } from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { router as nav } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { linkOf, MEETING, noNetwork, notOpenYet, PERSONAL, refuse } from './meeting-link.fixture';
import {
  back,
  enterRoom,
  ROOM_PATH,
  switchRoom,
  undisturbed,
  UNDISTURBED,
} from './running-room.fixture';
import { pressLink } from './warm-link.fixture';

// docs/72 Part 6: while a lesson's or a meeting's room runs on this phone, a meeting's link, and a
// link meant for somebody else, lead back to it.

const LANDING = '/teacher/today';
const answerRoom = mockAnswers.roomJoin;

beforeEach(resetLinks);

const ended = refuse(410, { code: 'meeting_ended' });
const meeting = () => ({ id: MEETING });
const CASES = [
  { what: 'its id, before the hour', key: MEETING, read: meeting, join: notOpenYet },
  { what: 'its id, after the end', key: MEETING, read: meeting, join: ended },
  { what: 'a token, open now', key: PERSONAL, read: meeting, join: answerRoom },
  { what: 'an old token', key: PERSONAL, read: refuse(404), join: answerRoom },
  { what: 'a token nobody answers about', key: PERSONAL, read: noNetwork, join: answerRoom },
];

test.each(CASES)('$what: back in the running room, no page', async ({ key, read, join }) => {
  const router = await enterRoom('teacher', LANDING);
  mockAnswers.meeting = read;
  mockAnswers.roomJoin = join;
  await pressLink(linkOf(key));
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
  expect(openBrowserAsync).not.toHaveBeenCalled();
  await back();
  expect(router.pathname()).toBe(LANDING);
});

test('a room that starts beneath the link’s screen comes back in front of it', async () => {
  const router = await enterRoom('teacher', LANDING);
  await switchRoom();
  mockAnswers.roomJoin = notOpenYet;
  await pressLink(linkOf(MEETING));
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
  await switchRoom();
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
});

test('a room joined again beneath the link leaves the chat over both alone', async () => {
  const router = await enterRoom('teacher', LANDING);
  await switchRoom();
  mockAnswers.roomJoin = notOpenYet;
  await pressLink(linkOf(MEETING));
  await act(async () => nav.push('/teacher/today/report/1'));
  await switchRoom();
  await pass(1_000);
  expect(router.pathname()).toBe('/teacher/today/report/1');
  await back();
  await pass(1_000);
  expect(router.pathname()).toBe(ROOM_PATH);
});

test('the meeting is entered later: its link pressed again once the room is left', async () => {
  const router = await enterRoom('teacher', LANDING);
  mockAnswers.roomJoin = notOpenYet;
  await pressLink(linkOf(MEETING));
  await pass(1_000);
  await switchRoom();
  await back();
  mockAnswers.roomJoin = answerRoom;
  await pressLink(linkOf(MEETING));
  await pass(1_000);
  expect(router.pathname()).toBe(`/room/meeting/${MEETING}`);
});

test.each([
  ['admin', '/'],
  ['assistant', '/assistant/lessons'],
  ['sales', '/sales/more'],
] as const)(
  '%s, pressing a teacher’s lesson link: back in the running room',
  async (role, home) => {
    const router = await enterRoom(role, home);
    await pressLink(`https://api.ayatalbayan.com/join/${TOKEN}`);
    await pass(1_000);
    expect(router.pathname()).toBe(ROOM_PATH);
    expect(undisturbed()).toEqual(UNDISTURBED);
    expect(openBrowserAsync).not.toHaveBeenCalled();
  },
);

const REPORT = 'https://app.ayatalbayan.com/teacher-report/';

test.each([
  { what: 'an old report link', role: 'teacher', home: LANDING, key: 'abc.def' },
  { what: 'another account’s report link', role: 'admin', home: '/', key: MEETING },
] as const)('$what offers its page; home is the running room', async ({ role, home, key }) => {
  const router = await enterRoom(role, home);
  await pressLink(`${REPORT}${key}`);
  expect(await screen.findByRole('button', { name: t.appLinks.openInBrowser })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.home }));
  expect(router.pathname()).toBe(ROOM_PATH);
  expect(undisturbed()).toEqual(UNDISTURBED);
});
