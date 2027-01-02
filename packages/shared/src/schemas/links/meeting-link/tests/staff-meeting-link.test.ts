import { describe, expect, it } from 'vitest';
import { claimedRows, linkRowOf } from '../../link-match';
import { staffMeetingLinkPath, staffMeetingOf, staffMeetingPage } from '../staff-meeting-link';
import { teacherJoinTokenSchema } from '../../teacher-join.schemas';

const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const ID = '33333333-3333-4333-8333-333333333333';
const segmentOf = (key: string) => staffMeetingLinkPath(key).slice('/join/'.length);

describe('a staff member’s meeting link /join/<id or token>.meeting', () => {
  it.each([
    ['id', ID, `/meeting/${ID}`],
    ['token', TOKEN, `/m/${TOKEN}`],
  ])('by %s: one shape builds it and reads it back, with its web page', (by, key, page) => {
    expect(staffMeetingLinkPath(key)).toBe(`/join/${key}.meeting`);
    const link = staffMeetingOf(segmentOf(key));
    expect(link).toEqual({ by, key });
    expect(link && staffMeetingPage(link)).toBe(page);
  });

  it.each([ID, TOKEN])('%s: on a link the staff app claims, in a join token’s shape', (key) => {
    const row = linkRowOf(`https://api.ayatalbayan.com${staffMeetingLinkPath(key)}`);
    expect(claimedRows('staff')).toContainEqual(row);
    // An app that knows no meetings then asks the api about it.
    expect(teacherJoinTokenSchema.safeParse(segmentOf(key)).success).toBe(true);
  });

  it.each([
    ['a lesson’s signed join token', `${'a'.repeat(48)}.${'b'.repeat(22)}`],
    ['the bare token', TOKEN],
    ['the bare id', ID],
    ['42 characters', `${TOKEN.slice(1)}.meeting`],
    ['44 characters', `${TOKEN}a.meeting`],
    ['an id cut short', `${ID.slice(1)}.meeting`],
    ['a path after the id', `${ID}/x.meeting`],
    ['a character outside base64url', `${TOKEN.slice(1)}/.meeting`],
    ['something after the mark', `${TOKEN}.meetings`],
    ['a second mark', `${TOKEN}.meeting.meeting`],
    ['a line break', `${TOKEN}.meeting\n`],
    ['a line break inside', `${ID}\n.meeting`],
    ['the mark alone', '.meeting'],
    ['nothing', ''],
  ])('%s is no meeting', (_name, other) => {
    expect(staffMeetingOf(other)).toBeNull();
  });
});
