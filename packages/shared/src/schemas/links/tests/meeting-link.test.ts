import { describe, expect, it } from 'vitest';
import { claimedRows, linkRowOf } from '../link-match';
import {
  meetingLinkOf,
  meetingLinkPath,
  meetingLinkToken,
  staffMeetingLinkPath,
  staffMeetingTokenOf,
} from '../meeting-link';
import { teacherJoinTokenSchema } from '../teacher-join.schemas';

const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const M = '33333333-3333-4333-8333-333333333333';
const S = '11111111-1111-4111-8111-111111111111';
const HOST = 'https://family.ayatalbayan.com';
const LINK = { token: TOKEN, ref: { meetingId: M, studentId: S } };

describe('a family’s meeting link /join/<token>?m=…&s=…', () => {
  it('is built and read back by one shape, on a link the family app claims', () => {
    const path = meetingLinkPath({ token: TOKEN, meetingId: M, studentId: S });
    expect(path).toBe(`/join/${TOKEN}?m=${M}&s=${S}`);
    expect(meetingLinkOf(`${HOST}${path}`)).toEqual(LINK);
    expect(claimedRows('family')).toContainEqual(linkRowOf(`${HOST}${path}`));
  });

  it('reads the ids in any order, beside what a browser or a chat added', () => {
    const extra = `${HOST}/join/${TOKEN}?utm=wa&s=${S}&m=${M}&x#top`;
    expect(meetingLinkOf(extra)).toEqual(LINK);
    expect(meetingLinkOf(`${HOST}/join/${TOKEN}/?m=${M}&s=${S}`)).toEqual(LINK);
  });

  it.each([
    ['no ids', ''],
    ['a missing student', `?m=${M}`],
    ['a missing meeting', `?s=${S}`],
    ['a bad meeting id', `?m=x&s=${S}`],
    ['a bad student id', `?m=${M}&s=../${S}`],
    ['a malformed escape', `?m=%E0%A4%A&s=${S}`],
  ])('a token with %s has no meeting to open in the app', (_name, query) => {
    expect(meetingLinkOf(`${HOST}/join/${TOKEN}${query}`)).toEqual({ token: TOKEN, ref: null });
  });

  it.each([
    ['42 characters', TOKEN.slice(1)],
    ['44 characters', `${TOKEN}a`],
    ['a lesson id', M],
    ['a character outside base64url', `${TOKEN.slice(1)}.`],
    ['an escaped character', `${TOKEN.slice(3)}%2F`],
    ['nothing', ''],
  ])('%s is no meeting link', (_name, token) => {
    expect(meetingLinkOf(`${HOST}/join/${token}?m=${M}&s=${S}`)).toBeNull();
    expect(meetingLinkToken.safeParse(token).success).toBe(false);
  });

  it('nor is another path or a deeper one', () => {
    expect(meetingLinkOf(`${HOST}/lesson/${TOKEN}?m=${M}&s=${S}`)).toBeNull();
    expect(meetingLinkOf(`${HOST}/join/${TOKEN}/more?m=${M}&s=${S}`)).toBeNull();
    expect(meetingLinkOf('')).toBeNull();
  });
});

describe('a staff member’s meeting link /join/<token>.meeting', () => {
  const STAFF_HOST = 'https://api.ayatalbayan.com';
  const segment = staffMeetingLinkPath(TOKEN).slice('/join/'.length);

  it('is built and read back by one shape, on a link the staff app claims', () => {
    expect(staffMeetingLinkPath(TOKEN)).toBe(`/join/${TOKEN}.meeting`);
    expect(staffMeetingTokenOf(segment)).toBe(TOKEN);
    const row = linkRowOf(`${STAFF_HOST}${staffMeetingLinkPath(TOKEN)}`);
    expect(claimedRows('staff')).toContainEqual(row);
  });

  it('passes for a join token, so an app that knows no meetings asks the api about it', () => {
    expect(teacherJoinTokenSchema.safeParse(segment).success).toBe(true);
  });

  it.each([
    ['a lesson’s signed join token', `${'a'.repeat(48)}.${'b'.repeat(22)}`],
    ['the bare token', TOKEN],
    ['42 characters', `${TOKEN.slice(1)}.meeting`],
    ['44 characters', `${TOKEN}a.meeting`],
    ['a character outside base64url', `${TOKEN.slice(1)}/.meeting`],
    ['something after the mark', `${TOKEN}.meetings`],
    ['a second mark', `${TOKEN}.meeting.meeting`],
    ['a line break', `${TOKEN}.meeting\n`],
    ['nothing', ''],
  ])('%s is no meeting', (_name, other) => {
    expect(staffMeetingTokenOf(other)).toBeNull();
  });
});
