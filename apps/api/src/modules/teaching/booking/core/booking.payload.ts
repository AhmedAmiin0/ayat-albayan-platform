import { registrationStatus, type BookingRequest } from '@ab/shared';
import type { LeadStatus, PackageSize } from '@ab/catalog';
import { bookingKindOf, type BookingKind, type Conflict, type DayTime } from '@ab/schedule';
import type { Occurrence } from '@ab/schedule';
import {
  leadTarget,
  lessonRows,
  type BookingPayload,
  type InvoiceRow,
  type SiblingRow,
} from './booking.mapper';
import { courseAudit, courseTie, type CourseLabel } from './booking.course-label';
import { confirmationDrafts } from './booking.messages';
import type { Resolved } from './booking.parties';
import type { Plan } from '@/modules/teaching/booking/plan/booking.plan';
import type { BookingTeacher } from './types';
import { isLeadBooking } from './request';

export type { CourseLabel } from './booking.course-label';

interface PayloadInput {
  req: BookingRequest;
  kind: BookingKind;
  teacher: BookingTeacher;
  who: Resolved;
  lead: { id: string; status: LeadStatus } | null;
  /** The first rule: the earliest time group (planSeries). */
  plan: Plan;
  /** The booking's other time groups, later in planSeries order; [] for one start time. */
  siblings: readonly Plan[];
  /** plan.occurrences[0], which the caller checked exists. */
  first: Occurrence;
  conflicts: Conflict[];
  /** The resolved meeting link copied onto every lesson. */
  meetingLink: string | null;
  /** The confirmation's link; null for a classroom teacher (the same-day reminder carries it). */
  confirmationLink: string | null;
  /** The missed lesson, for a makeup. */
  makeupOf: string | null;
  /** The assistant's course: the subscription's label and id on every rule, whatever was sent. */
  course?: CourseLabel | undefined;
}

/** The rule's package: the request's, or none for a makeup (it has no package of its own). */
const rulePackage = (req: BookingRequest, kind: BookingKind): PackageSize | null =>
  kind === 'makeup' ? null : (req.package ?? null);

/**
 * The lead path's new student (docs/11 §7): trial with a trial lesson, else as the request says
 * (schema default new); create_booking keeps this explicit status.
 */
function newStudentRow(who: Resolved, kind: BookingKind): Resolved['new_student'] {
  const s = who.new_student;
  if (!s || kind !== 'trial' || s.status !== 'new') return s;
  return { ...s, status: registrationStatus(true) };
}

/**
 * docs/18 row 1: a package lead starts `new`, `active` only on a positive payment. A status
 * sent by anyone but an admin becomes the registration status (both POST /booking controllers).
 */
export function clientRequest(req: BookingRequest, role: string | null): BookingRequest {
  if (role === 'admin' || !isLeadBooking(req)) return req;
  return {
    ...req,
    newStudent: { ...req.newStudent, status: registrationStatus(bookingKindOf(req) === 'trial') },
  };
}

/**
 * What every rule of the booking shares. The rule keeps only an explicit link, so a later change
 * of the teacher's link reaches the lessons the daily job generates (R-LES-01, issue B8).
 */
const ruleTie = (input: PayloadInput, pkg: PackageSize | null) => ({
  meeting_link: input.req.meetingLink ?? null,
  package: pkg,
  ...courseTie(input.course),
});

/** Other times' rules and lessons: the first one's link, package, subscription and override. */
function siblingRows(input: PayloadInput, pkg: PackageSize | null): SiblingRow[] {
  const { req, conflicts } = input;
  const tie = ruleTie(input, pkg);
  return input.siblings.map((p) => ({
    rule: { ...p.timing, ...tie },
    lessons: lessonRows({
      occurrences: p.occurrences,
      conflicts,
      reason: req.override?.reason ?? null,
      meetingLink: input.meetingLink,
    }),
  }));
}

/** audit.after.day_times only with per-day times (an old body's audit is unchanged). */
const dayTimeRow = (d: DayTime) => ({ weekday: d.weekday, start_time_local: d.startTimeLocal });
const dayTimesAudit = (req: BookingRequest) =>
  req.dayTimes?.length ? { day_times: req.dayTimes.map(dayTimeRow) } : {};

/** The audit row's `after`: what was booked and why (override, conflicts, day times). */
function auditAfter(input: PayloadInput, pkg: PackageSize | null, reason: string | null) {
  const { req, kind, conflicts } = input;
  return {
    kind,
    package: pkg,
    lead_id: req.leadId ?? null,
    override_reason: reason,
    conflicts: conflicts.map((c) => ({ ...c })),
    ...dayTimesAudit(req),
    ...(req.outsideHours ? { outside_hours: true } : {}),
    ...courseAudit(input.course),
  };
}

/** What create_booking writes (docs/10 §5 #14), minus the invoice the service resolves later. */
export function bookingPayload(input: PayloadInput): BookingPayload {
  const { req, kind, teacher, who, lead, plan, conflicts } = input;
  const reason = req.override?.reason ?? null;
  const pkg = input.course ? input.course.package : rulePackage(req, kind);
  const clientRequestId = { client_request_id: req.clientRequestId ?? null };
  return {
    rule: { ...plan.timing, teacher_id: teacher.id, ...ruleTie(input, pkg), ...clientRequestId },
    student_ids: who.student_ids,
    lead: lead && { id: lead.id, from: lead.status, to: leadTarget(lead.status, pkg) },
    new_guardian: who.new_guardian,
    new_student: newStudentRow(who, kind),
    lessons: lessonRows({
      occurrences: plan.occurrences,
      conflicts,
      reason,
      meetingLink: input.meetingLink,
    }),
    siblings: siblingRows(input, pkg),
    messages: confirmationDrafts({
      students: who.booked,
      firstStart: input.first.starts_at,
      meetingLink: input.confirmationLink,
      kind,
    }),
    makeup_of: input.makeupOf,
    invoice: null,
    audit: { after: auditAfter(input, pkg, reason) },
  };
}

/** The payload with its stored invoice (null for a trial); the audit row says where it's from. */
export function withInvoice(payload: BookingPayload, invoice: InvoiceRow | null): BookingPayload {
  const after = { ...payload.audit.after, invoice_source: invoice?.source ?? null };
  return { ...payload, invoice, audit: { after } };
}
