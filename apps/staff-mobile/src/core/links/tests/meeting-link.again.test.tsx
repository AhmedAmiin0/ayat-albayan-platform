import { mockAnswers, openLink, pass, pressAgain, resetLinks } from './link-harness.fixture';
import { t } from '@ab/mobile-kit';
import { screen } from 'expo-router/testing-library';
import { openBrowserAsync } from 'expo-web-browser';
import {
  linkOf,
  MEETING,
  MEETING_ROOM,
  meetingJoins,
  notOpenYet,
  PERSONAL,
  refuse,
  routeOf,
} from './meeting-link.fixture';
import { catchLinks, pressLink } from './warm-link.fixture';

// docs/72 Part 6: a meeting's link pressed again, or its reader back in the app, asks again.

const MINUTE = 60_000;
const answerRoom = mockAnswers.roomJoin;
const [early = ''] = t.meetings.internal.refusal.notOpenAt.split('{when}');
const ended = refuse(410, { code: 'meeting_ended' });

beforeEach(async () => {
  await resetLinks();
  catchLinks();
  mockAnswers.meeting = () => ({ id: MEETING });
});

const LINKS = [
  ['a personal token', PERSONAL],
  ['the meeting’s id', MEETING],
] as const;
const CLOSED = [
  ['not open yet', notOpenYet, new RegExp(`^${early}`)],
  ['over', ended, t.classroom.error.meeting_ended],
] as const;
const cases = LINKS.flatMap(([by, key]) =>
  CLOSED.map(([why, closed, words]) => ({ by, key, why, closed, words })),
);

describe.each(cases)('$why, by $by', ({ key, closed, words }) => {
  beforeEach(async () => {
    mockAnswers.roomJoin = closed;
    await openLink('teacher', routeOf(key));
    expect(await screen.findByText(words)).toBeTruthy();
    expect(screen.queryByText(t.appLinks.lessonWait)).toBeNull();
    await pass(5 * MINUTE);
    expect(meetingJoins()).toHaveLength(1);
  });

  test('the same link pressed again enters the meeting once it is open', async () => {
    mockAnswers.roomJoin = answerRoom;
    await pressLink(linkOf(key));
    expect(await screen.findByText(MEETING_ROOM)).toBeTruthy();
    expect(meetingJoins()).toHaveLength(2);
  });

  test('each return to the app asks once more, and says so again while it is closed', async () => {
    await pressAgain();
    await pass(MINUTE);
    expect(screen.getByText(words)).toBeTruthy();
    expect(meetingJoins()).toHaveLength(2);
    await pressAgain();
    await pass(MINUTE);
    expect(screen.getByText(words)).toBeTruthy();
    expect(meetingJoins()).toHaveLength(3);
    expect(openBrowserAsync).not.toHaveBeenCalled();
  });
});
