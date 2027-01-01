import { describe, expect, it } from 'vitest';
import { ALL_PUSH_KINDS, FAMILY_PUSH_KINDS } from '@ab/catalog';
import { notificationKind, webNotificationPath } from '../web-path';

const STUDENT = '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c';
const MEETING = '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d';
const PHONE = '+966500000001';
const REF = `t_${'a'.repeat(43)}`;

describe('webNotificationPath (R-NOT-01)', () => {
  it('admin kinds open the inbox thread, the dashboard or the student', () => {
    expect(webNotificationPath({ kind: 'new_lead', phone: PHONE }, 'admin')).toBe('/admin/inbox?phone=%2B966500000001');
    expect(webNotificationPath({ kind: 'new_message', phone: PHONE }, 'admin')).toBe('/admin/inbox?phone=%2B966500000001');
    expect(webNotificationPath({ kind: 'reminder_failed', phone: PHONE }, 'admin')).toBe('/admin/inbox?phone=%2B966500000001');
    expect(webNotificationPath({ kind: 'lesson_needs_confirmation', lessonId: STUDENT }, 'admin')).toBe('/admin');
    expect(webNotificationPath({ kind: 'report_submitted', studentId: STUDENT }, 'admin')).toBe(`/admin/students/${STUDENT}`);
    expect(webNotificationPath({ kind: 'payment_due', studentId: STUDENT }, 'admin')).toBe(`/admin/students/${STUDENT}`);
  });

  it('new_student: the teacher calendar for teachers, the student for admins', () => {
    const data = { kind: 'new_student', studentId: STUDENT, lessonId: MEETING };
    expect(webNotificationPath(data, 'teacher')).toBe('/teacher/calendar');
    expect(webNotificationPath(data, 'admin')).toBe(`/admin/students/${STUDENT}`);
    expect(webNotificationPath(data, 'sales')).toBe('/sales/students');
  });

  it('a schedule change: the teacher calendar for teachers, the student else; a family the portal', () => {
    for (const kind of ['lesson_rescheduled', 'lesson_cancelled', 'course_paused', 'course_resumed']) {
      const data = { kind, studentId: STUDENT, lessonId: MEETING };
      expect(webNotificationPath(data, 'teacher')).toBe('/teacher/calendar');
      expect(webNotificationPath(data, 'admin')).toBe(`/admin/students/${STUDENT}`);
      expect(webNotificationPath(data, 'guardian')).toBe('/portal');
    }
  });

  it('meeting_invite: the meeting room, or each portal’s meetings list without a valid id', () => {
    expect(webNotificationPath({ kind: 'meeting_invite', meetingId: MEETING }, 'sales')).toBe(`/meeting/${MEETING}`);
    expect(webNotificationPath({ kind: 'meeting_invite', meetingId: '../x' }, 'admin')).toBe('/admin/classrooms');
    expect(webNotificationPath({ kind: 'meeting_invite' }, 'teacher')).toBe('/teacher');
    expect(webNotificationPath({ kind: 'meeting_invite' }, 'sales')).toBe('/sales/meetings');
    expect(webNotificationPath({ kind: 'meeting_invite' }, 'assistant')).toBe('/assistant');
  });

  it('channel_message: the teacher’s «رسائل الطلاب» on that student (docs/31 §2), home for anyone else', () => {
    const id = 'a1b2c3d4-0000-4000-8000-000000000001';
    expect(webNotificationPath({ kind: 'channel_message', studentId: id }, 'teacher')).toBe(`/teacher/messages?student=${id}`);
    expect(webNotificationPath({ kind: 'channel_message' }, 'teacher')).toBe('/teacher/messages');
    expect(webNotificationPath({ kind: 'channel_message', studentId: id }, 'admin')).toBe('/admin');
    expect(webNotificationPath({ kind: 'channel_message', studentId: id }, 'assistant')).toBe('/assistant');
  });

  it('channel_message for the seated assistant (owner 2026-11-16): the student\'s chat opens', () => {
    const data = { kind: 'channel_message', studentId: STUDENT };
    expect(webNotificationPath(data, 'sales')).toBe(`/sales/students?student=${STUDENT}`);
    expect(webNotificationPath({ kind: 'channel_message' }, 'sales')).toBe('/sales/students');
    expect(webNotificationPath(data, 'guardian')).toBe('/portal');
  });

  it('payment_received: the student (owner 2026-11-05) for an admin, «الطلاب» for sales', () => {
    const data = { kind: 'payment_received', studentId: STUDENT };
    expect(webNotificationPath(data, 'admin')).toBe(`/admin/students/${STUDENT}`);
    expect(webNotificationPath({ kind: 'payment_received' }, 'admin')).toBe('/admin/students');
    expect(webNotificationPath(data, 'sales')).toBe('/sales/students');
  });

  it('commission_earned: «محفظتي» for sales (owner 2026-10-29), home for anyone else', () => {
    expect(webNotificationPath({ kind: 'commission_earned', commissionId: STUDENT }, 'sales')).toBe('/sales/earnings');
    expect(webNotificationPath({ kind: 'commission_earned' }, 'admin')).toBe('/admin');
    expect(webNotificationPath({ kind: 'commission_earned' }, 'teacher')).toBe('/teacher');
    expect(webNotificationPath({ kind: 'commission_earned' }, 'assistant')).toBe('/assistant');
  });

  it('google_sync_alert: «مزامنة Google» for admins (docs/26b §1), home for anyone else', () => {
    expect(webNotificationPath({ kind: 'google_sync_alert' }, 'admin')).toBe('/admin/settings/google');
    expect(webNotificationPath({ kind: 'google_sync_alert' }, 'teacher')).toBe('/teacher');
  });

  it('each portal keeps to its own pages', () => {
    expect(webNotificationPath({ kind: 'new_message', phone: PHONE }, 'teacher')).toBe('/teacher/inbox');
    expect(webNotificationPath({ kind: 'new_message', phone: PHONE }, 'sales')).toBe('/sales/inbox?phone=%2B966500000001');
    expect(webNotificationPath({ kind: 'new_message', phone: PHONE }, 'assistant')).toBe('/assistant');
    expect(webNotificationPath({ kind: 'lesson_needs_confirmation' }, 'teacher')).toBe('/teacher');
    expect(webNotificationPath({ kind: 'payment_due', studentId: STUDENT }, 'teacher')).toBe('/teacher/students');
  });

  it('a teacher chat push opens /teacher/chats/<ref>, never a phone (docs/71 Part 2)', () => {
    const chat = { kind: 'new_message', thread_ref: REF };
    expect(webNotificationPath(chat, 'teacher')).toBe(`/teacher/chats/${REF}`);
    expect(webNotificationPath({ ...chat, phone: PHONE }, 'teacher')).toBe(`/teacher/chats/${REF}`);
    expect(webNotificationPath({ ...chat, thread_ref: 't_short' }, 'teacher')).toBe('/teacher/inbox');
    expect(webNotificationPath({ ...chat, phone: PHONE }, 'admin')).toBe('/admin/inbox?phone=%2B966500000001');
  });

  it('falls back safely on a bad phone, a bad id, an unknown kind or a non-staff role', () => {
    expect(webNotificationPath({ kind: 'new_lead', phone: 'javascript:alert(1)' }, 'admin')).toBe('/admin/inbox');
    expect(webNotificationPath({ kind: 'report_submitted', studentId: '../../x' }, 'admin')).toBe('/admin/students');
    expect(webNotificationPath({ kind: 'nope' }, 'admin')).toBe('/admin');
    expect(webNotificationPath(null, 'teacher')).toBe('/teacher');
    expect(webNotificationPath({ kind: 'new_lead', phone: PHONE }, 'guardian')).toBe('/portal');
    expect(webNotificationPath({ kind: 'new_lead' }, null)).toBe('/');
  });

  it('the family kinds (docs/50 §5.6) open the family portal; a staff area its home', () => {
    for (const kind of FAMILY_PUSH_KINDS) {
      expect(webNotificationPath({ kind, studentId: STUDENT }, 'guardian')).toBe('/portal');
      expect(webNotificationPath({ kind }, 'student')).toBe('/portal');
      expect(webNotificationPath({ kind }, 'teacher')).toBe('/teacher');
      expect(notificationKind({ kind })).toBe(kind);
    }
  });

  it('the attendance ask and ring open the teacher home or the family portal (docs/76 §5)', () => {
    for (const kind of ['lesson_attend_ask', 'lesson_attend_ring']) {
      expect(webNotificationPath({ kind, lessonId: STUDENT }, 'teacher')).toBe('/teacher');
      expect(webNotificationPath({ kind, studentId: STUDENT }, 'guardian')).toBe('/portal');
      expect(webNotificationPath({ kind }, 'admin')).toBe('/admin');
    }
  });

  it('a lesson ring opens its room: the staff classroom, the family join page (docs/79 §3)', () => {
    for (const kind of ['lesson_call', 'lesson_call_missed']) {
      const data = { kind, lessonId: MEETING, studentId: STUDENT };
      expect(webNotificationPath(data, 'teacher')).toBe(`/classroom/${MEETING}`);
      expect(webNotificationPath(data, 'admin')).toBe(`/classroom/${MEETING}`);
      expect(webNotificationPath(data, 'guardian')).toBe(`/lesson/${MEETING}`);
      expect(webNotificationPath(data, 'student')).toBe(`/lesson/${MEETING}`);
    }
  });

  it('a lesson ring without a valid lesson id opens the home, never a crafted path', () => {
    for (const kind of ['lesson_call', 'lesson_call_missed']) {
      expect(webNotificationPath({ kind, lessonId: '../x' }, 'teacher')).toBe('/teacher');
      expect(webNotificationPath({ kind }, 'admin')).toBe('/admin');
      expect(webNotificationPath({ kind, lessonId: '../x' }, 'guardian')).toBe('/portal');
      expect(webNotificationPath({ kind, lessonId: 7 }, 'student')).toBe('/portal');
    }
  });

  it('every kind maps to a same-origin path for every staff role', () => {
    for (const kind of ALL_PUSH_KINDS) {
      for (const role of ['admin', 'teacher', 'sales', 'assistant'] as const) {
        expect(webNotificationPath({ kind }, role)).toMatch(/^\/[a-z]/);
      }
    }
    expect(webNotificationPath({ kind: 'app_update_required' }, 'sales')).toBe('/sales');
    expect(webNotificationPath({ kind: 'family_app_update' }, 'guardian')).toBe('/portal');
    expect(notificationKind({ kind: 'new_student' })).toBe('new_student');
    expect(notificationKind({ kind: 7 })).toBeNull();
  });
});
