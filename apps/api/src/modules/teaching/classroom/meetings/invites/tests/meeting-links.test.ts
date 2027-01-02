import { linkRowOf, meetingLinkOf } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const student = {
  kind: 'student',
  meeting_id: M,
  student_id: S,
  profile_id: null,
  phone_e164: null,
};
const nobodys: ReadonlySet<string> = new Set();
const teachersAmong = vi.fn().mockResolvedValue(nobodys);
const links = (on: boolean, family: string | null = FAMILY) =>
  new MeetingLinks(
    LINK_ORIGIN,
    family,
    readerOf(ClassroomSettings, { family_meeting_links_in_app: on }),
    { teachersAmong },
  );
const nobody = { profile_id: null, phone_e164: null };

describe('MeetingLinks (docs/81 §6)', () => {
  it('a student’s invitation opens the family app while the setting is on', async () => {
    const link = await links(true).personal(student, TOKEN, nobodys);
    expect(link).toBe(`${FAMILY}/join/${TOKEN}?m=${M}&s=${S}`);
    expect(linkRowOf(link)).toMatchObject({ app: 'family', claimed: true, prefix: '/join/' });
    expect(meetingLinkOf(link)).toEqual({ token: TOKEN, ref: { meetingId: M, studentId: S } });
  });

  it('the setting off, or no family address: the shared /m/ link', async () => {
    const web = `${LINK_ORIGIN}/m/${TOKEN}`;
    expect(await links(false).personal(student, TOKEN, nobodys)).toBe(web);
    expect(await links(true, null).personal(student, TOKEN, nobodys)).toBe(web);
  });

  it('a typed phone’s and the general link stay /m/', async () => {
    const on = links(true);
    const invitee = { ...nobody, kind: 'phone', meeting_id: M, student_id: null };
    expect(await on.personal(invitee, TOKEN, nobodys)).toBe(`${LINK_ORIGIN}/m/${TOKEN}`);
    expect(linkRowOf(on.shared(TOKEN))).toMatchObject({ ...SHARED_LINK, prefix: '/m/' });
  });
});

describe('MeetingLinks for a teacher (docs/72 Part 6)', () => {
  const API = 'https://api.ayatalbayan.com';
  const NUMBER = '+201000000101';
  const picked = { ...nobody, kind: 'staff', meeting_id: M, student_id: null, profile_id: S };
  const typed = { ...picked, kind: 'phone', profile_id: null, phone_e164: NUMBER };
  const both: ReadonlySet<string> = new Set([S, NUMBER]);
  /** The same two and a family, as the invitation knows them before their rows are stored. */
  const staffMember = { kind: 'staff', profileId: S, phone: null } as const;
  const number = { kind: 'phone', profileId: null, phone: NUMBER } as const;
  const family = { kind: 'student', profileId: null, phone: '+201000000102' } as const;
  beforeEach(() => {
    vi.stubEnv('API_PUBLIC_URL', API);
    teachersAmong.mockReset().mockResolvedValue(both);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('picked from the staff or typed by number: a link the installed staff app claims', async () => {
    const own = [links(false).staff(picked, both), await links(false).personal(typed, TOKEN, both)];
    expect(own).toEqual([`${API}/join/${M}.meeting`, `${API}/join/${TOKEN}.meeting`]);
    for (const link of own)
      expect(linkRowOf(link ?? '')).toMatchObject({ app: 'staff', claimed: true });
  });

  it('the whole list is asked about at once, by login or number, never a family’s', async () => {
    expect(await links(false).teachers([staffMember, number, family])).toEqual(both);
    expect(teachersAmong.mock.calls).toEqual([[{ profileIds: [S], phones: [NUMBER] }]]);
  });

  it('no public address of the api: no read, no link of their own, a typed number keeps /m/', async () => {
    vi.stubEnv('API_PUBLIC_URL', '');
    expect(await links(true).teachers([staffMember, number])).toEqual(nobodys);
    expect(teachersAmong).not.toHaveBeenCalled();
    expect(links(true).staff(picked, both)).toBeNull();
    expect(await links(true).personal(typed, TOKEN, both)).toBe(`${LINK_ORIGIN}/m/${TOKEN}`);
  });

  it('any other staff member: no link of their own, since their app opens none', () => {
    expect(links(true).staff(picked, nobodys)).toBeNull();
  });

  it('a family’s link is never a teacher’s, even on a teacher’s number', async () => {
    const parent = { ...student, phone_e164: NUMBER };
    const own = await links(true).personal(parent, TOKEN, both);
    expect(own).toBe(`${FAMILY}/join/${TOKEN}?m=${M}&s=${S}`);
    expect(await links(false).personal(parent, TOKEN, both)).toBe(`${LINK_ORIGIN}/m/${TOKEN}`);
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
