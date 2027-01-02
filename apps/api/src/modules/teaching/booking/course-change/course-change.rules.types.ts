import type { PackageSize } from '@ab/catalog';

/** A rule of the course, with what its replacement keeps (link, package, lead, students). */
export interface ChangeRule {
  id: string;
  status: 'active' | 'paused' | 'ended';
  teacher_id: string;
  tz: string;
  byday: number[];
  /** Postgres time "HH:MM:SS". */
  start_time_local: string;
  duration_min: number;
  starts_on: string;
  ends_on: string | null;
  first_rule_id: string | null;
  package: PackageSize | null;
  meeting_link: string | null;
  created_from_lead_id: string | null;
  schedule_rule_students: {
    student_id: string;
    student: { meeting_link_override: string | null } | null;
  }[];
  /** How course_rules_of (migration 991) attributes it; absent = linked by subscription_id. */
  course?: CourseRuleRef;
}

/**
 * course_rules_of: a rule of the course. linked = its subscription_id; else the student's rule
 * inside the package's period, its lessons counting only in [from_on, until_on). clean = false:
 * cannot be attributed (a group, or it runs into the next package).
 */
export interface CourseRuleRef {
  rule_id: string;
  linked: boolean;
  clean: boolean;
  from_on: string | null;
  until_on: string | null;
}
