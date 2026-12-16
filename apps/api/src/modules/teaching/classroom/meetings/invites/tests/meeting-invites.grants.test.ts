import { systemPermissionsOf } from '@ab/catalog';
import type { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import { MEETING_ID, NOW, scheduledRow } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { OPEN_PHONE, openThread, STAFF_ID, STUDENT_A, stored } from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import { meetingServices, type MeetingServices } from '@/modules/teaching/classroom/meetings/schedule/meeting-services.fakes';

// docs/72 Part 7 item 8 through the real services: the keys gate the teacher's meetings, and a
// student invitee gets a meeting_invite card in their chat.
let s: MeetingServices;
const fail = async (p: Promise<unknown>) =>
  (await p.catch((e: unknown) => e)) as HttpException;
const without = (...drop: string[]): AuthUser => ({
  ...TEACHER,
  permissions: systemPermissionsOf('teacher').filter((p) => !drop.includes(p)),
});
const STUDENT = { kind: 'student' as const, studentId: STUDENT_A };
const GUARDIAN = { id: 'g1', name: 'أم سهيلة', phone_e164: OPEN_PHONE, tz: 'Africa/Cairo' };

beforeEach(() => {
  s = meetingServices();
  s.mq.byId.mockResolvedValue(scheduledRow());
  s.m.picks.teacherStudentIds.mockResolvedValue([STUDENT_A]);
  s.m.picks.staff.mockResolvedValue([{ id: STAFF_ID, full_name: 'أ. مريم', role: 'admin', tz: 'Asia/Riyadh' }]);
  s.m.picks.students.mockResolvedValue([{ id: STUDENT_A, name: 'سهيلة', code: 'AB-0001', guardian: GUARDIAN }]);
  s.m.threads.thread.mockImplementation(async (phone: string) => openThread(phone, NOW));
});

describe('teacher meeting keys', () => {
  it('a teacher without meetings.invite_students cannot invite a student: 403, nothing stored or posted', async () => {
    const e = await fail(s.invites.add({ user: without('meetings.invite_students'), id: MEETING_ID, invitees: [STUDENT] }, NOW));
    expect([e.getStatus(), e.getResponse()]).toMatchObject([403, { code: 'missing_permission', permission: 'meetings.invite_students' }]);
    expect(s.m.invitees.insert).not.toHaveBeenCalled();
    expect(s.m.cards.postToStudents).not.toHaveBeenCalled();
  });

  it('nor resend to one already invited', async () => {
    const family = stored({ meeting_id: MEETING_ID, kind: 'student', student_id: STUDENT_A, phone_e164: OPEN_PHONE, display_name: 'أم سهيلة', channel: 'link' });
    s.m.invitees.byId.mockResolvedValue(family);
    const user = without('meetings.invite_students');
    const e = await fail(s.invites.resend({ user, id: MEETING_ID, inviteeId: family.id, clientRequestId: '00000000-0000-4000-8000-0000000000bb' }, NOW));
    expect(e.getStatus()).toBe(403);
  });

  it('without meetings.instant: no instant meeting; a scheduled one still goes', async () => {
    const user = without('meetings.instant');
    expect((await fail(s.create.create({ user, body: {} }, NOW))).getStatus()).toBe(403);
    expect(s.mq.insert).not.toHaveBeenCalled();
    await s.create.create({ user, body: { startsAt: '2026-10-06T12:00:00Z', durationMin: 45 } }, NOW);
    expect(s.mq.insert).toHaveBeenCalledTimes(1);
  });

  it('the invitee options list only the kinds the teacher may invite', async () => {
    expect(await s.invites.options(without('meetings.invite_staff'), {})).toEqual([
      expect.objectContaining({ kind: 'student', id: STUDENT_A }),
    ]);
    expect(s.m.picks.staff).not.toHaveBeenCalled();
    const onlyStaff = await s.invites.options(without('meetings.invite_students'), {});
    expect(onlyStaff.map((o) => o.kind)).toEqual(['staff']);
  });
});

describe('the student hears it in the chat', () => {
  it('inviting a student posts one meeting_invite card to their chat; staff get none', async () => {
    await s.invites.add({ user: TEACHER, id: MEETING_ID, invitees: [STUDENT, { kind: 'staff', profileId: STAFF_ID }] }, NOW);
    expect(s.m.cards.postToStudents).toHaveBeenCalledWith({
      studentIds: [STUDENT_A],
      card: { type: 'meeting_invite', meeting_id: MEETING_ID, starts_at: '2026-10-05T12:00:00.000Z' },
      body: 'دعوة إلى اجتماع',
    });
  });

  it('a meeting created with a student invitee posts it too', async () => {
    await s.create.create({ user: TEACHER, body: { startsAt: '2026-10-06T12:00:00Z', durationMin: 45, invitees: [STUDENT] } }, NOW);
    const posted = expect.objectContaining({ studentIds: [STUDENT_A] });
    expect(s.m.cards.postToStudents).toHaveBeenCalledWith(posted);
  });
});
