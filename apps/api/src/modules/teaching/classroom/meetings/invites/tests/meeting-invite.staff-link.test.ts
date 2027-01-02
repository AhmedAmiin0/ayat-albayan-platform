import { staffMeetingTokenOf } from '@ab/shared';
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
const tokenOf = (link: string | null): string =>
  staffMeetingTokenOf((link ?? '').replace(`${API}/join/`, '')) ?? '';

function services(teacher: boolean) {
  const s = meetingServices();
  s.mq.byId.mockResolvedValue(scheduledRow());
  s.m.picks.staff.mockResolvedValue([profile]);
  s.m.picks.isTeacher.mockResolvedValue(teacher);
  s.m.threads.thread.mockImplementation(async (phone: string) => openThread(phone, NOW));
  return s;
}

const staff = { kind: 'staff', profileId: STAFF_ID } as const;
const phone = { kind: 'phone', phone: OPEN_PHONE } as const;

describe('the link of an invited teacher', () => {
  beforeEach(() => vi.stubEnv('API_PUBLIC_URL', API));
  afterEach(() => vi.unstubAllEnvs());

  it('picked from the staff: told in the app as before, with a link and a text to copy once', async () => {
    const s = services(true);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff] };
    const [result] = await s.invites.add(input, NOW);
    expect(result).toMatchObject({ kind: 'staff', channel: 'in_app', status: 'sent' });
    const token_hash = hashMeetingToken(tokenOf(result?.link ?? null));
    expect(s.m.invitees.update).toHaveBeenCalledWith(result?.id, { token_hash });
    expect(result?.invitation_text).toContain(result?.link);
    expect(s.m.push.notifyProfiles).toHaveBeenCalledTimes(1);
    expect(s.m.threads.enqueue).not.toHaveBeenCalled();
  });

  it('typed by the number on record: the WhatsApp text carries the same kind of link', async () => {
    const s = services(true);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [phone] };
    const [result] = await s.invites.add(input, NOW);
    expect(tokenOf(result?.link ?? null)).toHaveLength(43);
    expect(s.m.threads.enqueue.mock.calls[0]?.[0].body).toContain(result?.link);
  });

  it('any other staff member or number: no link, and the web’s /m/, as before', async () => {
    const s = services(false);
    const input = { user: ADMIN, id: MEETING_ID, invitees: [staff, phone] };
    const [member, typed] = await s.invites.add(input, NOW);
    expect([member?.link, member?.invitation_text]).toEqual([null, null]);
    expect(typed?.link?.startsWith(`${ORIGIN}/m/`)).toBe(true);
    const hashed = s.m.invitees.update.mock.calls.filter(([, patch]) => 'token_hash' in patch);
    expect(hashed.map(([id]) => id)).toEqual([typed?.id]);
  });

  it('told again: a fresh link, and the one shown before stops working', async () => {
    const s = services(true);
    const row = { meeting_id: MEETING_ID, kind: 'staff', profile_id: STAFF_ID };
    const invitee = stored({ ...row, display_name: 'مريم', channel: 'in_app', status: 'sent' });
    s.m.invitees.byId.mockResolvedValue(invitee);
    const input = { user: ADMIN, id: MEETING_ID, inviteeId: invitee.id, clientRequestId: 'r' };
    const { link } = await s.invites.resend(input, NOW);
    const token_hash = hashMeetingToken(tokenOf(link));
    expect(s.m.invitees.update).toHaveBeenCalledWith(invitee.id, { token_hash });
  });
});
