import { linkRowOf, meetingLinkOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { familyWebOrigin } from '@/modules/teaching/classroom/classroom.config';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { newMeetingToken } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import { MeetingLinks } from '@/modules/teaching/classroom/meetings/invites/meeting-links';

const M = '33333333-3333-4333-8333-333333333333';
const S = '11111111-1111-4111-8111-111111111111';
const TOKEN = newMeetingToken();
const FAMILY = 'https://family.ayatalbayan.com';
const student = { kind: 'student', meeting_id: M, student_id: S };
const links = (on: boolean, family: string | null = FAMILY) =>
  new MeetingLinks(
    LINK_ORIGIN,
    family,
    readerOf(ClassroomSettings, { family_meeting_links_in_app: on }),
  );

describe('MeetingLinks (docs/81 §6)', () => {
  it('a student’s invitation opens the family app while the setting is on', async () => {
    const link = await links(true).personal(student, TOKEN);
    expect(link).toBe(`${FAMILY}/join/${TOKEN}?m=${M}&s=${S}`);
    expect(linkRowOf(link)).toMatchObject({ app: 'family', claimed: true, prefix: '/join/' });
    expect(meetingLinkOf(link)).toEqual({ token: TOKEN, ref: { meetingId: M, studentId: S } });
  });

  it('the setting off, or no family address: the shared /m/ link', async () => {
    const web = `${LINK_ORIGIN}/m/${TOKEN}`;
    expect(await links(false).personal(student, TOKEN)).toBe(web);
    expect(await links(true, null).personal(student, TOKEN)).toBe(web);
  });

  it('a typed phone’s, a staff member’s and the general link stay /m/', async () => {
    const on = links(true);
    for (const kind of ['phone', 'staff']) {
      const invitee = { kind, meeting_id: M, student_id: null };
      expect(await on.personal(invitee, TOKEN)).toBe(`${LINK_ORIGIN}/m/${TOKEN}`);
    }
    expect(linkRowOf(on.shared(TOKEN))).toMatchObject({ ...SHARED_LINK, prefix: '/m/' });
  });
});

describe('familyWebOrigin: the family address in WEB_ORIGIN', () => {
  it.each([
    [`https://app.ayatalbayan.com,${FAMILY}`, FAMILY],
    [` https://app.example.org , https://family.example.org/ `, 'https://family.example.org'],
    ['https://app.example.org', null],
    ['https://app.example.org,https://old.example.org', null],
    ['http://localhost:5173,http://family.localhost:5183', null],
    ['https://app.example.org,https://familyx.example.org', null],
    ['', null],
  ])('%s → %s', (webOrigin, origin) => {
    expect(familyWebOrigin(webOrigin)).toBe(origin);
  });
});
