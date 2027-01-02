import type { CourseRuleRow } from '@/modules/teaching/booking/core/course-read';

/** A course rule with its plan; the inner join keeps only the student's own rules. */
export const COURSE_RULE_SELECT =
  'id, subscription_id, teacher_id, duration_min, start_time_local, tz, byday, starts_on, ends_on, status, first_rule_id, sub:subscriptions!inner(package, lessons_total, lessons_used_before), teacher:teachers(tz), schedule_rule_students!inner(student_id)' as const;

/** A rule with whose package it carries. */
export const OWN_RULE_SELECT =
  'rule:schedule_rules!inner(starts_on, ends_on, package, status, sub:subscriptions(student_id))';

export const pickRule = (
  r: Omit<CourseRuleRow, 'subscription_id' | 'sub'>,
): Omit<CourseRuleRow, 'subscription_id' | 'sub'> => ({
  id: r.id,
  teacher_id: r.teacher_id,
  duration_min: r.duration_min,
  start_time_local: r.start_time_local,
  tz: r.tz,
  byday: r.byday,
  starts_on: r.starts_on,
  ends_on: r.ends_on,
  status: r.status,
  first_rule_id: r.first_rule_id,
  teacher: r.teacher,
});
