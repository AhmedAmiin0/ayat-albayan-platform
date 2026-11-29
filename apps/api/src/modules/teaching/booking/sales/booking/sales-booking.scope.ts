import type { BookingRequest } from '@ab/shared';
import { bookingKindOf, type BookingKind } from '@ab/schedule';
import { HttpException } from '@nestjs/common';
import { z } from 'zod';
import { forbidden } from '@/common/http/errors';
import type { SalesOwnership } from '@/modules/sales/sales';
import { isLeadBooking } from '@/modules/teaching/booking/core/request';

const all = (ids: readonly string[], allowed: readonly string[]): boolean =>
  ids.every((id) => allowed.includes(id));

/**
 * What /sales/booking checks ownership against (SalesBookingScope): her leads, families and
 * students while SalesOwnershipRule enforces it (require assignee AND auto-assign ON); null
 * otherwise = no ownership check at all (docs/16 row 39). null is NOT
 * NO_OWNERSHIP (owns nothing): never write `own ?? NO_OWNERSHIP`, it would block everyone.
 */
export type BookingOwnership = SalesOwnership | null;

/**
 * A course: false = none (kind_not_allowed), true = hers (self.sales_money), 'any' = ANY student.
 */
export type CourseGrant = boolean | 'any';

type RequestCheck = readonly [
  code: string,
  fails: (req: BookingRequest, kind: BookingKind, canCourse: CourseGrant) => boolean,
];

/** What the assistant may never send, checked in this order. */
const REQUEST_CHECKS: readonly RequestCheck[] = [
  ['override_not_allowed', (req) => !!req.override],
  ['kind_not_allowed', (_req, kind, can) => kind === 'makeup' || (kind === 'package' && !can)],
  ['meeting_link_not_allowed', (req) => !!req.meetingLink],
  ['invoice_not_allowed', (req) => !!req.invoice],
];

/**
 * What an assistant (base role sales) may book (R-ASST-01): a free TRIAL, and with self.sales_money
 * (`canCourse`) the weekly course of a subscription she sold (kind 'package', no invoice: the money
 * is the subscription's). Never a makeup, never over a clash (the override is the admin's,
 * R-SCH-04), never a custom meeting link or an invoice: these always hold. A course is one existing
 * student, of HERS while ownership is checked (own not null). A trial too, only while it is: her
 * own leads' families and her own students, and a new guardian must be the family
 * of one of her leads (its phone is one of hers): otherwise any phone could be typed in to attach
 * an existing family. 403 with the code: override_not_allowed, kind_not_allowed,
 * meeting_link_not_allowed, invoice_not_allowed, then course_one_student / not_your_student (a
 * course), or (ON only) not_your_lead, not_your_student, not_your_family. canCourse 'any'
 * (sales.renew_any, docs/16 row 38): a course of ANY one student.
 */
export function assertBookingScope(
  req: BookingRequest,
  own: BookingOwnership,
  canCourse: CourseGrant = false,
): void {
  const kind = bookingKindOf(req);
  const refused = REQUEST_CHECKS.find(([, fails]) => fails(req, kind, canCourse));
  if (refused) throw forbidden(refused[0]);
  if (kind === 'package') {
    assertCourse(req, own, canCourse);
    return;
  }
  if (own) assertOwned(req, own); // null = the rule does not enforce: any lead, family or student
}

/**
 * A course: exactly one existing student (no lead, no new family), one of hers while ownership
 * is checked (null = any), or any with the grant 'any' (sales.renew_any). Split out for the
 * complexity cap (10).
 */
function assertCourse(req: BookingRequest, own: BookingOwnership, grant: CourseGrant): void {
  if (isLeadBooking(req) || req.studentIds.length !== 1 || req.leadId)
    throw forbidden('course_one_student');
  assertOwnStudents(req.studentIds, grant === 'any' ? null : own);
}

// Split from assertBookingScope to stay under the complexity cap (10).
function assertOwned(req: BookingRequest, own: SalesOwnership): void {
  if (req.leadId && !own.leadIds.includes(req.leadId)) throw forbidden('not_your_lead');
  if (!isLeadBooking(req)) {
    if (!all(req.studentIds, own.studentIds)) throw forbidden('not_your_student');
    return;
  }
  if (!own.phones.includes(req.guardian.phone_e164)) throw forbidden('not_your_family');
}

/**
 * The teachers list and the slots grid name a student only when it is hers (any student while own
 * is null).
 */
export function assertOwnStudents(ids: readonly string[], own: BookingOwnership): void {
  if (own && !all(ids, own.studentIds)) throw forbidden('not_your_student');
}

const duplicateBody = z.object({
  code: z.literal('duplicate_student'),
  candidates: z.array(z.object({ id: z.string(), name: z.string() })).catch([]),
});
type Candidate = z.infer<typeof duplicateBody>['candidates'][number];

/**
 * 409 duplicate_student names the guardian's children, as id and name only (never notes or the
 * guardian id). While ownership is checked only her own children are listed (she could not book the
 * others: not_your_student); with own = null every child, which the chat's people panel shows her
 * anyway (docs/16 decision 1, salesPeople). Any other error passes through.
 */
export function scopeDuplicates(e: Error, own: BookingOwnership): Error {
  if (!(e instanceof HttpException) || e.getStatus() !== 409) return e;
  const body = duplicateBody.safeParse(e.getResponse());
  if (!body.success) return e;
  const mine = (c: Candidate): boolean => !own || own.studentIds.includes(c.id);
  const candidates = body.data.candidates.filter(mine).map(({ id, name }) => ({ id, name }));
  return new HttpException(
    { code: 'duplicate_student', message: 'duplicate_student', candidates },
    409,
  );
}
