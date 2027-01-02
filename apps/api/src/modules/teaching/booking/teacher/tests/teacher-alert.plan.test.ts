import { describe, expect, it } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import { teacherAlerts, type AlertLesson } from '@/modules/teaching/booking/teacher/teacher-alert.plan';

const NOW = new Date('2026-10-01T08:00:00Z');
const T1 = { id: 'T1', profile_id: 'P1', phone_e164: '+201001234567', tz: 'Africa/Cairo' };
const T2 = { id: 'T2', profile_id: null, phone_e164: '+966552147730', tz: 'Asia/Riyadh' };
const T3 = { ...T1, id: 'T3', profile_id: 'P3' };
const lesson = (id: string, startsAt: string, teacher: AlertLesson['teacher']): AlertLesson => ({ id, starts_at: startsAt, teacher });
const STUDENTS = [{ id: 's1', name: 'سهيلة' }, { id: 's2', name: 'مريم' }];

describe('teacherAlerts (R-NOT-03)', () => {
  it('one alert per distinct teacher, about their FIRST lesson of the booking, in their tz', () => {
    const lessons = [lesson('L2', '2026-10-06T14:00:00Z', T1), lesson('L1', '2026-10-04T14:00:00Z', T1)];
    const [plan, ...rest] = teacherAlerts({ lessons, students: STUDENTS, kind: 'package', now: NOW });
    expect(rest).toEqual([]);
    expect(plan?.push).toEqual({
      kind: 'new_student',
      subject: 'L1',
      vars: { student: 'سهيلة ومريم', when: expect.stringContaining('17:00') },
      data: { lessonId: 'L1', studentId: 's1' },
      profileIds: ['P1'],
    });
    expect(plan?.message).toMatchObject({
      phone_e164: '+201001234567',
      lesson_id: 'L1',
      guardian_id: null,
      template_key: 'teacher_new_student',
      template_params: { '1': 'سهيلة ومريم', '2': expect.stringContaining('17:00'), '3': 'اشتراك' },
      dedup_key: 'teacher_new_student:L1:T1',
      expires_at: '2026-10-04T14:00:00.000Z',
    });
  });

  it('two students added to one lesson are two alerts; one who left is told by the bell only', () => {
    const lessons = [lesson('L1', '2026-10-04T14:00:00Z', T1)];
    const of = (id: string, action: 'add' | 'remove', scope: 'one' | 'remaining' = 'one') => {
      const change = { id, action, scope };
      const students = STUDENTS.slice(0, 1);
      return teacherAlerts({ lessons, students, kind: 'package', change, now: NOW })[0];
    };
    const keys = ['r1', 'r2'].map((id) => [of(id, 'add')?.push?.subject, of(id, 'add')?.message?.dedup_key]);
    expect(keys).toEqual([
      ['L1:r1', 'teacher_new_student:L1:T1:r1'],
      ['L1:r2', 'teacher_new_student:L1:T1:r2'],
    ]);
    expect(of('r3', 'add')?.push).not.toHaveProperty('title');
    const words = ar.lessons.place.teacher;
    expect(of('r4', 'remove')).toMatchObject({ push: words.one, message: null });
    expect(of('r5', 'remove', 'remaining')?.push).toMatchObject(words.remaining);
  });

  it('a stand-in who holds one of the remaining lessons reads of that lesson alone', () => {
    const regular = lesson('L1', '2026-10-04T14:00:00Z', T1);
    const given = { ...lesson('L2', '2026-10-11T14:00:00Z', T3), stand_in_for: 'T1' };
    const change = { id: 'r6', action: 'remove', scope: 'remaining' } as const;
    const students = STUDENTS.slice(0, 1);
    const input = { lessons: [regular, given], students, kind: 'package', change, now: NOW } as const;
    const words = ar.lessons.place.teacher;
    expect(teacherAlerts(input).map(({ push }) => push?.body)).toEqual([
      words.remaining.body,
      words.one.body,
    ]);
  });

  it('a trial reads «تجريبية»; two teachers get two alerts', () => {
    const lessons = [lesson('L1', '2026-10-04T14:00:00Z', T1), lesson('L9', '2026-10-05T14:00:00Z', T2)];
    const plans = teacherAlerts({ lessons, students: STUDENTS.slice(0, 1), kind: 'trial', now: NOW });
    expect(plans.map((p) => p.message?.dedup_key)).toEqual(['teacher_new_student:L1:T1', 'teacher_new_student:L9:T2']);
    expect(plans[1]?.message?.template_params['3']).toBe('تجريبية');
    expect(plans[1]?.message?.template_params['2']).toContain('17:00');
  });

  it('no login = no bell row; no phone = no WhatsApp row; no teacher = nothing', () => {
    const noPhone = { ...T1, phone_e164: null };
    const plans = teacherAlerts({ lessons: [lesson('L1', '2026-10-04T14:00:00Z', T2), lesson('L2', '2026-10-04T15:00:00Z', noPhone), lesson('L3', '2026-10-04T16:00:00Z', null)], students: STUDENTS, kind: 'makeup', now: NOW });
    expect(plans).toHaveLength(2);
    expect(plans[0]).toMatchObject({ push: null, message: expect.objectContaining({ phone_e164: '+966552147730' }) });
    expect(plans[1]).toMatchObject({ push: expect.objectContaining({ profileIds: ['P1'] }), message: null });
  });

  it('no WhatsApp row for an inactive teacher or a disabled login; the bell still decides by profile (owner 2026-10-25)', () => {
    for (const off of [{ status: 'inactive' as const }, { profile: { disabled_at: '2026-10-25T00:00:00Z' } }]) {
      const [plan] = teacherAlerts({ lessons: [lesson('L1', '2026-10-04T14:00:00Z', { ...T1, ...off })], students: STUDENTS, kind: 'trial', now: NOW });
      expect(plan?.message).toBeNull();
      expect(plan?.push).not.toBeNull();
    }
  });
});
