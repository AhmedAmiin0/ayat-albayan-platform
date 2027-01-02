import { TEMPLATE_KEYS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { AUTOMATIC_KEYS, isAutomatic } from '@/modules/messaging/whatsapp/sender/automatic';

const ADMIN = 'a0000000-0000-4000-8000-000000000001';

describe('isAutomatic: job-made reminders, classroom links, follow-ups, renewals and lesson ratings', () => {
  it.each([
    'lesson_reminder',
    'lesson_reminder_meet',
    'lesson_reminder_plain',
    'lesson_reminder_24h',
    'teacher_lesson_reminder',
    'teacher_lesson_reminder_meet',
    'lesson_join_link',
    'follow_up_slots',
    'renewal_due',
    'lesson_rating',
    'academy_package_renewal_link_v1',
    'package_finished',
  ])('%s queued by a job (created_by null) is automatic; sent by an admin it is not', (key) => {
    expect(isAutomatic({ template_key: key, created_by: null })).toBe(true);
    expect(isAutomatic({ template_key: key, created_by: ADMIN })).toBe(false);
  });

  it.each([
    'booking_confirmation',
    'booking_confirmation_meet',
    'report_ready',
    'report_ready_v2',
    'lesson_feedback_request',
    null,
  ])('%s is never automatic', (key) => {
    expect(isAutomatic({ template_key: key, created_by: null })).toBe(false);
  });

  it('every registry key is classified: a new key fails here until it is automatic or sent on an action', () => {
    // lesson_join_link is automatic from the reminders job but manual when created_by is set.
    const onAction = [
      'booking_confirmation',
      'booking_confirmation_meet',
      'booking_confirmation_plain',
      'report_ready',
      'lesson_feedback_request',
      'teacher_new_student',
    ];
    // A schedule change a person made: never held by the automatic switch.
    onAction.push('lesson_rescheduled', 'lesson_cancelled', 'course_paused', 'course_resumed');
    // The report's link to the family and the teacher, after a teacher submitted it.
    onAction.push('report_ready_family', 'report_ready_teacher', 'report_ready_v2');
    // teacher_lesson_v3 / _v4 also carry the new-student alert (a booking): never held.
    onAction.push('teacher_lesson_v3', 'teacher_lesson_v4');
    expect([...AUTOMATIC_KEYS, ...onAction].sort()).toEqual([...TEMPLATE_KEYS].sort());
  });

  it('teacher_lesson_v3: automatic as the same-day reminder, never as the new-student alert', () => {
    const v3 = { template_key: 'teacher_lesson_v3', created_by: null };
    expect(isAutomatic({ ...v3, dedup_key: 'teacher_lesson_reminder:l1:t1' })).toBe(true);
    expect(isAutomatic({ ...v3, dedup_key: 'teacher_new_student:l1:t1' })).toBe(false);
  });

  it('teacher_lesson_v4: the same rule as v3', () => {
    const v4 = { template_key: 'teacher_lesson_v4', created_by: null };
    expect(isAutomatic({ ...v4, dedup_key: 'teacher_lesson_reminder:l1:t1' })).toBe(true);
    expect(isAutomatic({ ...v4, dedup_key: 'teacher_new_student:l1:t1' })).toBe(false);
  });

  it('the schedule-change notices are not automatic, even job-made (a resume by the daily job)', () => {
    for (const key of [
      'lesson_rescheduled',
      'lesson_cancelled',
      'course_paused',
      'course_resumed',
    ]) {
      expect(isAutomatic({ template_key: key, created_by: null }), key).toBe(false);
    }
  });
});
