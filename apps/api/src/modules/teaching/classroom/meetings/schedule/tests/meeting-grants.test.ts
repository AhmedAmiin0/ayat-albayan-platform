import { systemPermissionsOf } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { ADMIN, ASSISTANT, SALES, TEACHER } from '@/modules/teaching/classroom/classroom.fakes';
import {
  assertMayCreateMeeting,
  assertMayInvite,
  mayInviteKind,
} from '@/modules/teaching/classroom/meetings/schedule/meeting-grants';

// docs/72 Part 7 item 8: a teacher's meetings follow meetings.instant, meetings.invite_staff and
// meetings.invite_students; meetings.write (the route's key) stays the scheduled meeting.
const without = (user: AuthUser, ...drop: string[]): AuthUser => ({
  ...user,
  permissions: systemPermissionsOf(user.role ?? 'teacher').filter((p) => !drop.includes(p)),
});
const refusal = (run: () => void): unknown => {
  try {
    run();
    return 'allowed';
  } catch (e) {
    const err = e as { getStatus: () => number; getResponse: () => object };
    return { status: err.getStatus(), ...err.getResponse() };
  }
};
const SCHEDULED = { startsAt: '2026-12-20T10:00:00Z' };

describe('assertMayCreateMeeting', () => {
  it('a teacher holding the keys (the system role) creates instant and scheduled meetings', () => {
    expect(refusal(() => assertMayCreateMeeting(TEACHER, {}))).toBe('allowed');
    expect(refusal(() => assertMayCreateMeeting(TEACHER, SCHEDULED))).toBe('allowed');
  });

  it('without meetings.instant: 403 for an instant meeting, a scheduled one still goes', () => {
    const t = without(TEACHER, 'meetings.instant');
    expect(refusal(() => assertMayCreateMeeting(t, {}))).toEqual({
      status: 403,
      code: 'missing_permission',
      message: 'missing_permission',
      permission: 'meetings.instant',
    });
    expect(refusal(() => assertMayCreateMeeting(t, SCHEDULED))).toBe('allowed');
  });

  it('a role holding only meetings.instant: an instant meeting, never a scheduled one', () => {
    const instantOnly: AuthUser = { ...ASSISTANT, permissions: ['meetings.instant'] };
    expect(refusal(() => assertMayCreateMeeting(instantOnly, {}))).toBe('allowed');
    expect(refusal(() => assertMayCreateMeeting(instantOnly, SCHEDULED))).toMatchObject({
      status: 403,
      permission: 'meetings.write',
    });
    const teacher = { ...TEACHER, permissions: ['meetings.instant'] } satisfies AuthUser;
    expect(refusal(() => assertMayCreateMeeting(teacher, SCHEDULED))).toMatchObject({
      permission: 'meetings.write',
    });
  });

  it('a role holding meetings.write (the assistant) keeps instant meetings without the key', () => {
    expect(refusal(() => assertMayCreateMeeting(ASSISTANT, {}))).toBe('allowed');
    expect(refusal(() => assertMayCreateMeeting(ASSISTANT, SCHEDULED))).toBe('allowed');
  });

  it('checks the invitees it is created with', () => {
    const t = without(TEACHER, 'meetings.invite_students');
    const body = { ...SCHEDULED, invitees: [{ kind: 'student' as const, studentId: 'x' }] };
    expect(refusal(() => assertMayCreateMeeting(t, body))).toMatchObject({
      permission: 'meetings.invite_students',
    });
  });
});

describe('assertMayInvite', () => {
  it('a teacher without meetings.invite_students cannot invite a student, staff still', () => {
    const t = without(TEACHER, 'meetings.invite_students');
    expect(refusal(() => assertMayInvite(t, ['student']))).toMatchObject({ status: 403, permission: 'meetings.invite_students' });
    expect(refusal(() => assertMayInvite(t, ['staff']))).toBe('allowed');
  });

  it('a teacher without meetings.invite_staff cannot invite the team', () => {
    const t = without(TEACHER, 'meetings.invite_staff');
    expect(refusal(() => assertMayInvite(t, ['student', 'staff']))).toMatchObject({ permission: 'meetings.invite_staff' });
    expect(refusal(() => assertMayInvite(t, []))).toBe('allowed');
  });

  it('a typed phone needs no key here (the resolver keeps it to admin and sales)', () => {
    expect(refusal(() => assertMayInvite(without(TEACHER, 'meetings.invite_students'), ['phone']))).toBe('allowed');
  });

  it('other roles are not held to the teacher keys: admin, sales, an assistant', () => {
    for (const user of [ADMIN, SALES, ASSISTANT, without(SALES, 'meetings.invite_students')]) {
      expect(refusal(() => assertMayInvite(user, ['staff', 'student']))).toBe('allowed');
      expect(refusal(() => assertMayCreateMeeting(user, {}))).toBe('allowed');
    }
  });
});

describe('mayInviteKind', () => {
  it('tells the invitee options which kinds to list', () => {
    const t = without(TEACHER, 'meetings.invite_staff');
    expect([mayInviteKind(t, 'staff'), mayInviteKind(t, 'student')]).toEqual([false, true]);
    expect([mayInviteKind(ADMIN, 'staff'), mayInviteKind(TEACHER, 'student')]).toEqual([true, true]);
  });
});
