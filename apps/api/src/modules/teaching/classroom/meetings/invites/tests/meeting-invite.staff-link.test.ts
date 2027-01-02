import { staffMeetingOf } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  NOW,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { hashMeetingToken } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import {
  OPEN_PHONE,
  openThread,
  STAFF_ID,
  stored,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import {
  meetingServices,
  ORIGIN,
} from '@/modules/teaching/classroom/meetings/schedule/meeting-services.fakes';

// docs/72 Part 6: a teacher's own invitation link opens the meeting's room in the staff app.

const API = 'https://api.example.test';
const profile = { id: STAFF_ID, full_name: 'مريم', role: 'teacher', tz: 'Asia/Riyadh' };
/** Names the meeting alone, so whoever it is forwarded to meets the staff sign-in. */
const OWN_LINK = `${API}/join/${MEETING_ID}.meeting`;

const namedIn = (link: string | null | undefined) =>
  staffMeetingOf((link ?? '').replace(`${API}/join/`, '')) ?? { by: null, key: '' };

function services(teacher: boolean) {
  const s = meetingServices();
  s.mq.byId.mockResolvedValue(scheduledRow());
  s.m.picks.staff.mockResolvedValue([profile]);
  s.m.picks.teachersAmong.mockResolvedValue(new Set(teacher ? [STAFF_ID, OPEN_PHONE] : []));
  s.m.threads.thread.mockImplementation(async (phone: string) => openThread(phone, NOW));
  return s;
}

const staff = { kind: 'staff', profileId: STAFF_ID } as const;
const phone = { kind: 'phone', phone: OPEN_PHONE } as const;

describe('the link of an invited teacher', () => {
  beforeEach(() => vi.stubEnv('API_PUBLIC_URL', API));
  afterEach(() => vi.unstubAllEnvs());

  it('picked from the staff: told in the app as before, with a link and a text to copy', async () => {
    const s = services(true);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff] };
    const [result] = await s.invites.add(input, NOW);
    expect(result).toMatchObject({ kind: 'staff', channel: 'in_app', status: 'sent' });
    expect(result?.link).toBe(OWN_LINK);
    expect(result?.invitation_text).toContain(OWN_LINK);
    expect(s.m.push.notifyProfiles).toHaveBeenCalledTimes(1);
    expect(s.m.threads.enqueue).not.toHaveBeenCalled();
  });

  it('their row holds no token, and everyone after them in the list is reached', async () => {
    const s = services(true);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff, phone] };
    const [member, typed] = await s.invites.add(input, NOW);
    const hashed = s.m.invitees.update.mock.calls.filter(([, patch]) => patch.token_hash);
    expect(hashed.map(([id]) => id)).toEqual([typed?.id]);
    expect([member?.status, typed?.status]).toEqual(['sent', 'sent']);
    expect(s.m.threads.enqueue).toHaveBeenCalledTimes(1);
  });

  it('the link is known before the bell: a read that fails tells nobody', async () => {
    const s = services(true);
    s.m.picks.teachersAmong.mockRejectedValue(new Error('db error'));
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff] };
    await expect(s.invites.add(input, NOW)).rejects.toThrow('db error');
    expect(s.m.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('typed by the number on record: the WhatsApp text carries their personal link', async () => {
    const s = services(true);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [phone] };
    const [result] = await s.invites.add(input, NOW);
    const { by, key } = namedIn(result?.link);
    const token_hash = hashMeetingToken(key);
    expect(by).toBe('token');
    expect(s.m.invitees.update).toHaveBeenCalledWith(result?.id, { token_hash });
    expect(s.m.threads.enqueue.mock.calls[0]?.[0].body).toContain(result?.link);
  });

  it('any other staff member or number: no link, and the web’s /m/, as before', async () => {
    const s = services(false);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff, phone] };
    const [member, typed] = await s.invites.add(input, NOW);
    expect([member?.link, member?.invitation_text]).toEqual([null, null]);
    expect(typed?.link?.startsWith(`${ORIGIN}/m/`)).toBe(true);
  });

  it('told again: a second bell and the same link', async () => {
    const s = services(true);
    const row = { meeting_id: MEETING_ID, kind: 'staff', profile_id: STAFF_ID };
    const invitee = stored({ ...row, display_name: 'مريم', channel: 'in_app', status: 'sent' });
    s.m.invitees.byId.mockResolvedValue(invitee);
    const input = { user: ADMIN, id: MEETING_ID, inviteeId: invitee.id, clientRequestId: 'r' };
    expect((await s.invites.resend(input, NOW)).link).toBe(OWN_LINK);
    expect(s.m.push.notifyProfiles).toHaveBeenCalledTimes(1);
  });
});
