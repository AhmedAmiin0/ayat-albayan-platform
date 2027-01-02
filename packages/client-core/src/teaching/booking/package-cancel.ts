import type { SalesPackageCancelCheck } from '@ab/shared';

/** The check's query key, under ['sales']: what a sales write invalidates covers it. */
export const salesPackageCancelKey = (
  subscriptionId: string,
): readonly ['sales', 'package-cancel', string] => ['sales', 'package-cancel', subscriptionId];

const OFFERED: readonly unknown[] = [null, 'course_unattributed'];

/**
 * Shown when the server allows the cancel (same check as the POST), or would once the student who
 * shares the course is taken off, which the dialog says; hidden while unknown.
 */
export const packageCancelOffered = (check: SalesPackageCancelCheck | undefined): boolean =>
  OFFERED.includes(check?.block);
