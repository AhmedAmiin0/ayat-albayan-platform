import { meetingLinkOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  NOW,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { hashMeetingToken } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import {
  FAMILY_ORIGIN,
  meetingServices,
  ORIGIN,
} from '@/modules/teaching/classroom/meetings/schedule/meeting-services.fakes';
import {
  OPEN_PHONE,
  openThread,
  STUDENT_A,
  stored,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';

// docs/81 §6: with the setting on, a student's invitation, new or resent, is the family link.

const REQ = '00000000-0000-4000-8000-0000000000bb';
const family = stored({
  ...{ meeting_id: MEETING_ID, kind: 'student', student_id: STUDENT_A, phone_e164: OPEN_PHONE },
  ...{ display_name: 'أم سهيلة', channel: 'link', status: 'window_closed' },
});

function services(on: boolean) {
  const s = meetingServices({ family_meeting_links_in_app: on });
  s.mq.byId.mockResolvedValue(scheduledRow());
  s.m.picks.teacherStudentIds.mockResolvedValue([STUDENT_A]);
  s.m.invitees.byId.mockResolvedValue(family);
  s.m.threads.thread.mockImplementation(async (phone: string) => openThread(phone, NOW));
  const resend = () =>
    s.invites.resend(
      { user: TEACHER, id: MEETING_ID, inviteeId: family.id, clientRequestId: REQ },
      NOW,
    );
  return { s, resend };
}

describe('a resent student invitation', () => {
  it('on: the family link, with only its token’s hash stored and the same link in the text', async () => {
    const { s, resend } = services(true);
    const { link, invitation_text } = await resend();
    expect(link?.startsWith(`${FAMILY_ORIGIN}/join/`)).toBe(true);
    const parsed = meetingLinkOf(link ?? '');
    expect(parsed?.ref).toEqual({ meetingId: MEETING_ID, studentId: STUDENT_A });
    const token_hash = hashMeetingToken(parsed?.token ?? '');
    expect(s.m.invitees.update).toHaveBeenCalledWith(family.id, { token_hash });
    expect(invitation_text).toContain(link);
  });

  it('off: the web link, as today', async () => {
    const { link } = await services(false).resend();
    expect(link?.startsWith(`${ORIGIN}/m/`)).toBe(true);
  });
});
