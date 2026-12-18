import type { PackageSize } from '@ab/catalog';

/**
 * PR #113 review M3 / M4: the server owns a course's package (null = a custom count) and ties it to
 * its subscription.
 */
export type CourseLabel = {
  package: PackageSize | null;
  subscriptionId: string;
  /** The earlier course a renewal follows, for the audit row; null = none. */
  follows?: string | null;
  /** Who booked it, for the audit row; absent = the assistant. */
  by?: 'admin';
};

/** rule.subscription_id only on a course (the assistant's or the admin's tied package). */
export const courseTie = (course: CourseLabel | undefined) =>
  course ? { subscription_id: course.subscriptionId } : {};

/**
 * audit.after names the course (its subscription), who booked it and the course it follows.
 */
export const courseAudit = (course: CourseLabel | undefined) =>
  course
    ? {
        by: course.by ?? 'sales',
        subscription_id: course.subscriptionId,
        follows: course.follows ?? null,
      }
    : {};
