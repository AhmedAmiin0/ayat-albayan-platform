import type { CourseSubscription } from '@ab/shared';
import { HttpStatus } from '@nestjs/common';
import { httpError } from '@/common/http/errors';

interface Check {
  fails: boolean;
  status: HttpStatus;
  code: string;
}

const check = (fails: boolean, status: HttpStatus, code: string): Check => ({
  fails,
  status,
  code,
});

/** Throws the first failing check's code. */
function refuseFirst(checks: readonly Check[]): void {
  const failed = checks.find((c) => c.fails);
  if (failed) throw httpError(failed.status, failed.code);
}

interface Read {
  sub: CourseSubscription | null;
  status: string | null;
  durationMin: number;
}

/**
 * The package the admin names must be this student's and active (its money is recorded) and of the
 * request's lesson length; the package size sent is ignored (the rule gets the package's own).
 */
export function assertNamedPackage({ sub, status, durationMin }: Read): CourseSubscription {
  if (!sub || status !== 'active') throw httpError(HttpStatus.CONFLICT, 'subscription_required');
  refuseFirst([check(sub.duration !== durationMin, HttpStatus.BAD_REQUEST, 'course_mismatch')]);
  return sub;
}

/** One course per package, and only while lessons are left (v_subscription_balance.remaining). */
export function assertBookable(facts: { booked: boolean; remaining: number }): void {
  refuseFirst([
    check(facts.booked, HttpStatus.CONFLICT, 'course_exists'),
    check(facts.remaining <= 0, HttpStatus.CONFLICT, 'course_finished'),
  ]);
}

/**
 * The lessons the course gets: the count both wizards show (lessons_to_book), else the balance's.
 * 409 course_exists when each one left has its date on a shared course.
 */
export function lessonsLeft(sub: CourseSubscription, remaining: number): number {
  const left = sub.lessons_to_book ?? remaining;
  refuseFirst([check(remaining > 0 && left <= 0, HttpStatus.CONFLICT, 'course_exists')]);
  return left;
}
