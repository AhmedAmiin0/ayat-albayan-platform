import { canPickTrialDate, type BookingRequest } from '@ab/shared';
import { bookingKindOf } from '@ab/schedule';
import { HttpStatus } from '@nestjs/common';
import type { MovedTrial } from './trial-date.plan';
import type { TrialStudent } from './trial-date.repo';
import { httpError } from '@/common/http/errors';
import { isLeadBooking } from '@/modules/teaching/booking/core/request';

// A new trial date is for one existing student with no invoice and no running subscription.

/**
 * The request with its id fixed (a move's new lesson id) and, for a move, every student of that
 * trial.
 */
export interface TrialTarget {
  req: BookingRequest & { studentIds: string[]; clientRequestId: string };
  old: MovedTrial | null;
}

/**
 * 400 trial_date_invalid unless the body is one existing student's trial; returns that student's
 * id.
 */
export function trialStudentId(req: BookingRequest): string {
  const one = onlyStudent(req);
  if (!one || !isPlainTrial(req)) throw httpError(HttpStatus.BAD_REQUEST, 'trial_date_invalid');
  return one;
}

const onlyStudent = (req: BookingRequest) =>
  !isLeadBooking(req) && req.studentIds.length === 1 ? req.studentIds[0] : undefined;

/** A trial with no lead and no invoice. */
const isPlainTrial = (req: BookingRequest) =>
  bookingKindOf(req) === 'trial' && !req.leadId && !req.invoice;

/**
 * 404 student_not_found; 409 trial_date_subscribed for a running subscription (they change their
 * course instead).
 */
export function assertCanPick(student: TrialStudent | null): TrialStudent {
  if (!student) throw httpError(HttpStatus.NOT_FOUND, 'student_not_found');
  if (!canPickTrialDate(student.status))
    throw httpError(HttpStatus.CONFLICT, 'trial_date_subscribed', { status: student.status });
  return student;
}

interface TargetInput {
  req: BookingRequest;
  studentId: string;
  old: MovedTrial | null;
  requestId: string;
}

/**
 * A move books the trial's own students (siblings of one trial lesson move together, like a
 * reschedule).
 */
export function targetOf({ req, studentId, old, requestId }: TargetInput): TrialTarget {
  const studentIds = old ? old.student_ids : [studentId];
  return { req: { ...req, studentIds, clientRequestId: req.clientRequestId ?? requestId }, old };
}
