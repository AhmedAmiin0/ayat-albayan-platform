import type { BookingRequest } from '@ab/shared';
import { bookingKindOf } from '@ab/schedule';
import { HttpException } from '@nestjs/common';
import { z } from 'zod';
import { forbidden } from '@/common/http/errors';
import type { SalesOwnership } from '@/modules/sales/sales/sales-ownership';

const all = (ids: readonly string[], allowed: readonly string[]): boolean => ids.every((id) => allowed.includes(id));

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

/** The package a course is booked for is chosen here (SalesCourse), never named by her client. */
const namesPackage = z.object({ subscriptionId: z.uuid() });

/** Fields only the admin's POST /booking takes, each refused with its 403 code, in this order. */
const ADMIN_ONLY: readonly { code: string; sent: (req: BookingRequest) => boolean }[] = [
  { code: 'override_not_allowed', sent: (req) => Boolean(req.override) },
  { code: 'subscription_not_allowed', sent: (req) => namesPackage.safeParse(req).success },
];

/**
 * What an assistant (base role sales) may book (R-ASST-01): a free TRIAL, and with self.sales_money
 * (`canCourse`) the weekly course of a subscription she sold (kind 'package', no invoice: the money
 * is the subscription's). Never a makeup, never over a clash (the override is the admin's,
 * R-SCH-04), never a custom meeting link or an invoice: these always hold. A course is one existing
 * student, of HERS while ownership is checked (own not null). A trial too, only while it is: her
 * own leads' families and her own students, and a new guardian must be the family
 * of one of her leads (its phone is one of hers): otherwise any phone could be typed in to attach
 * an existing family. 403 with the code: override_not_allowed, subscription_not_allowed,
 * kind_not_allowed, meeting_link_not_allowed, invoice_not_allowed, then course_one_student /
 * not_your_student (a course), or (ON only) not_your_lead, not_your_student, not_your_family.
 * canCourse 'any' (sales.renew_any, docs/16 row 38): a course of ANY one student.
 */
export function assertBookingScope(req: BookingRequest, own: BookingOwnership, canCourse: CourseGrant = false): void {
  const refused = ADMIN_ONLY.find((field) => field.sent(req));
  if (refused) throw forbidden(refused.code);
  const kind = bookingKindOf(req);
  if (kind === 'makeup' || (kind === 'package' && !canCourse)) throw forbidden('kind_not_allowed');
  if (req.meetingLink) throw forbidden('meeting_link_not_allowed');
  if (req.invoice) throw forbidden('invoice_not_allowed');
  if (kind === 'package') return assertCourse(req, own, canCourse);
  if (own) assertOwned(req, own); // null = the rule does not enforce: any lead, family or student
}

/**
 * A course: exactly one existing student (no lead, no new family), one of hers while ownership
 * is checked (null = any), or any with the grant 'any' (sales.renew_any). Split out for the
 * complexity cap (10).
 */
function assertCourse(req: BookingRequest, own: BookingOwnership, grant: CourseGrant): void {
  if (!('studentIds' in req) || req.studentIds.length !== 1 || req.leadId) throw forbidden('course_one_student');
  assertOwnStudents(req.studentIds, grant === 'any' ? null : own);
}

// Split from assertBookingScope to stay under the complexity cap (10).
function assertOwned(req: BookingRequest, own: SalesOwnership): void {
  if (req.leadId && !own.leadIds.includes(req.leadId)) throw forbidden('not_your_lead');
  if ('studentIds' in req) {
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

type Candidate = { id: string; name: string };
const isCandidates = (v: unknown): v is Candidate[] =>
  Array.isArray(v) && v.every((c) => typeof c === 'object' && c !== null && typeof c.id === 'string' && typeof c.name === 'string');

/**
 * 409 duplicate_student names the guardian's children, as id and name only (never notes or the
 * guardian id). While ownership is checked only her own children are listed (she could not book the
 * others: not_your_student); with own = null every child, which the chat's people panel shows her
 * anyway (docs/16 decision 1, salesPeople). Any other error passes through.
 */
export function scopeDuplicates(e: Error, own: BookingOwnership): Error {
  if (!(e instanceof HttpException) || e.getStatus() !== 409) return e;
  const body = e.getResponse();
  if (typeof body !== 'object' || body === null || !('code' in body) || body.code !== 'duplicate_student') return e;
  const raw = 'candidates' in body ? body.candidates : [];
  const mine = (c: Candidate): boolean => !own || own.studentIds.includes(c.id);
  const candidates = (isCandidates(raw) ? raw : []).filter(mine).map(({ id, name }) => ({ id, name }));
  return new HttpException({ code: 'duplicate_student', message: 'duplicate_student', candidates }, 409);
}
