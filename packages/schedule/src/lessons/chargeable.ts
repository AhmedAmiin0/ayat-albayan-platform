import { cancelPolicyOf, type CancelCharge, type LessonStatus } from '@ab/catalog';

const HOUR = 3_600_000;

export interface ChargeableInput {
  /** The status the lesson is moving to. */
  status: LessonStatus;
  startsAt: Date;
  /** When the change is recorded (the API's `now`). Only matters for `excused`. */
  at: Date;
  /** settings.late_cancel_hours. null = policy OFF, the default until the owner sets it. */
  lateCancelHours: number | null;
}

/**
 * Late means within late_cancel_hours before the start (the boundary instant counts as late, and
 * so does anything after the start); never while the policy is off.
 */
function isLateCancel({ startsAt, at, lateCancelHours }: ChargeableInput): boolean {
  if (lateCancelHours === null) return false;
  return at.getTime() >= startsAt.getTime() - lateCancelHours * HOUR;
}

const CHARGE: Readonly<Record<CancelCharge, (input: ChargeableInput) => boolean>> = {
  never: () => false,
  when_late: isLateCancel,
  always: () => true,
};

/** Whether a cancel under this charge rule takes the lesson from the package. */
export function cancelCharges(charge: CancelCharge, input: ChargeableInput): boolean {
  return CHARGE[charge](input);
}

/**
 * Does this lesson consume the student's package? Stored in lesson_students.chargeable.
 * A cancellation follows CANCEL_POLICY (@ab/catalog, keyed by who cancelled). A moved lesson
 * doesn't; its replacement carries the charge. Every other status keeps the column default
 * (true): nothing is consumed until an outcome.
 */
export function isChargeable(input: ChargeableInput): boolean {
  if (input.status === 'rescheduled') return false;
  const policy = cancelPolicyOf(input.status);
  return policy ? cancelCharges(policy.chargesPackage, input) : true;
}
