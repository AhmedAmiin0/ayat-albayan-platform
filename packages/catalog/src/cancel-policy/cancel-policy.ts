import { z } from 'zod';
import { lessonStatusSchema } from '../enums';
import { cancelBySchema, cancelPolicySchema, type CancelPolicy } from './cancel-policy.schemas';

/**
 * The one cancel rule, keyed by who cancelled (docs/72 Part 7 item 1, R-SCH-07). A teacher's
 * cancel returns the lesson to the student's package and is unpaid to the teacher; the owner may
 * change this default here. The package side (isChargeable in @ab/schedule) and the pay side
 * (lessonCountsForPay in @ab/money) read this table; its SQL twin public.lesson_counts_for_pay
 * must change with it (e2e pay-rule.sql spec).
 */
export const CANCEL_POLICY = z
  .record(cancelBySchema, cancelPolicySchema)
  .readonly()
  .decode({
    teacher: { chargesPackage: 'never', paysTeacher: false },
    admin: { chargesPackage: 'never', paysTeacher: false },
    student: { chargesPackage: 'when_late', paysTeacher: false },
  });

/** The canceller a stored status names; null for a status no cancellation leaves. */
const cancellerByStatus = z.record(lessonStatusSchema, cancelBySchema.nullable()).readonly();
export const CANCELLED_BY = cancellerByStatus.decode({
  scheduled: null,
  confirmed: null,
  completed: null,
  late: null,
  no_show: null,
  rescheduled: null,
  cancelled_by_teacher: 'teacher',
  cancelled_by_admin: 'admin',
  excused: 'student',
});

/** The cancel rule of a stored status (any string, as the pay rows hold it); null when none. */
export function cancelPolicyOf(status: string): CancelPolicy | null {
  const known = lessonStatusSchema.safeParse(status);
  const by = known.success ? CANCELLED_BY[known.data] : null;
  return by === null ? null : CANCEL_POLICY[by];
}
