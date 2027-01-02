import { z } from 'zod';
import type { CancelBlock } from '@ab/money';
import { courseTieSchema } from '@ab/schedule';

// The assistant cancels any student's unused package behind subscriptions.stop, with audit.

const BLOCKS = [
  'already_cancelled',
  'has_payments',
  'has_lessons',
  'has_commission',
  'course_unattributed',
] as const satisfies readonly CancelBlock[];

/** The `:id` of /sales/packages/:id/cancel (the subscription). */
export const salesPackageIdSchema = z.uuid();

/** GET /sales/packages/:id/cancel: why the POST would answer 409 (its code), or null. */
export const salesPackageCancelCheckSchema = z.object({
  subscriptionId: z.string(),
  block: z.enum(BLOCKS).nullable(),
  /** Booked future lessons the cancel would cancel with the package. */
  lessons: z.number().int().min(0),
  /** course_unattributed: the student to take off first, and the lesson to open for it. */
  shared: courseTieSchema.nullish(),
});
export type SalesPackageCancelCheck = z.infer<typeof salesPackageCancelCheckSchema>;

/** The cancelled package, never with a price since it may not be hers. */
export const salesPackageCancelledSchema = z.object({
  id: z.string(),
  status: z.literal('cancelled'),
  cancelledLessons: z.number().int().min(0),
});
export type SalesPackageCancelled = z.infer<typeof salesPackageCancelledSchema>;
