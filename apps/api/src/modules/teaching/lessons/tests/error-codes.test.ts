import { TIME_EDIT_ERRORS } from '@ab/schedule';
import ar from '@ab/shared/i18n/ar.json';
import { describe, expect, it } from 'vitest';

// Rule 10: every domain error code the lessons / scheduling routes return (docs/10 §3 Errors)
// has an Arabic message the web and mobile apps can show by `code`. `conflict` is shown per
// kind from booking.conflict.<kind>.
const CODES = [
  'invalid_transition',
  'not_started',
  'slot_taken',
  'rule_not_active',
  // A group's rule: moved, extended and ended from the group's own page.
  'series_rule',
  // The yes of one family (a WhatsApp answer, a sales confirm) on a lesson of a group.
  'group_lesson',
  // «This lesson and all after it» while another student shares one of them (R-SCH-14).
  'course_unattributed',
  'no_rule',
  'no_occurrences',
  'range_too_large',
  'teacher_not_linked',
  'date_in_past',
  'starts_before_lesson',
  'proposal_pending',
  'proposal_decided',
  'student_not_in_lesson',
  // Sales' one-lesson move / cancel (POST /sales/lessons/:id/…, docs/16 row 37).
  'lesson_ended',
  'not_your_student',
  'lesson_not_found',
  // Correcting a completed lesson the auto-held job did not close.
  'not_auto_held',
  'earning_paid',
  // A substitute man for a girl (R-OPEN).
  'gender_rule',
  ...TIME_EDIT_ERRORS,
];

describe('lessons.error messages in ar.json', () => {
  it('has exactly one message per error code', () => {
    expect(Object.keys(ar.lessons.error).sort()).toEqual([...CODES].sort());
  });

  it('uses Western digits only (no Arabic-Indic numerals)', () => {
    for (const msg of Object.values(ar.lessons.error)) expect(msg).not.toMatch(/[٠-٩]/);
  });
});
