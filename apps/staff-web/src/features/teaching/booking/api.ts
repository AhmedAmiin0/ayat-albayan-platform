import type { BookingRequest } from '@ab/shared';
import {
  adminCourseCalls,
  guardianCalls,
  salesCourseCalls,
  salesWeeklySlotsQueryOptions,
  teachersFor,
  weeklySlotsQueryOptions,
  type TaughtChild,
  type WeeklySlotsInput,
} from '@ab/client-core';
import {
  PACKAGE_SIZES,
  type Gender,
  type PackageSize,
  type Program,
  type RouteOwner as BookingMode,
} from '@ab/catalog';
import type { BookingResult } from '@ab/schedule';
import { queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { BOOKING_KINDS, type BookingKind } from './draft/contract';
import { bookingCallsOf } from './mode';
import { guardianKeys } from '@/features/people/keys';
import { bookingKeys } from './booking.keys';

// Booking routes (docs/10 §5, rows 12–14) + the guardian row for the quote currency.

/** GET /booking/teachers: active teachers with load and availability; `child`: who may teach it. */
export const bookingTeachersQuery = (
  f: { program: Program; gender: Gender | null; child?: TaughtChild | undefined },
  mode: BookingMode = 'admin',
) => {
  const child = teachersFor(f.child ?? {});
  const query = { program: f.program, gender: f.gender ?? undefined, ...child };
  return queryOptions({
    queryKey: bookingKeys.teachers(mode, JSON.stringify(query)),
    queryFn: () => bookingCallsOf[mode].teachers(query),
  });
};

const WEEKLY_READS = { admin: weeklySlotsQueryOptions, sales: salesWeeklySlotsQueryOptions };

/** GET {base}/weekly-slots (docs/75): each weekday's times over the course's weeks. */
export const weeklySlotsQuery = (query: WeeklySlotsInput, mode: BookingMode = 'admin') =>
  WEEKLY_READS[mode](call, query);

const guardians = guardianCalls(call);

/** GET /guardians/:id: the stored country picks the price currency (docs/08 §1). */
export const guardianQuery = (id: string) =>
  queryOptions({ queryKey: guardianKeys.detail(id), queryFn: () => guardians.get(id) });

const adminCourse = adminCourseCalls(call);

/** GET /booking/course?studentId= (booking.write): a package's course the admin books at once. */
export const adminCourseQuery = (studentId: string) =>
  queryOptions({
    queryKey: bookingKeys.course(studentId),
    queryFn: () => adminCourse.view(studentId),
  });

const salesCourse = salesCourseCalls(call);

/** PUT /sales/booking/course/draft: null = kept until the payment. */
async function saveCourseDraft(body: BookingRequest): Promise<BookingResult | null> {
  const saved = await salesCourse.draft(body);
  return saved.state === 'booked' ? saved.booking : null;
}

/**
 * POST /booking: one transaction (rule + lessons + queued confirmations). 409 = conflicts. A held
 * course (`hold`) is saved as a draft instead: null.
 */
export const createBooking = (body: BookingRequest, mode: BookingMode = 'admin', hold = false) =>
  hold ? saveCourseDraft(body) : bookingCallsOf[mode].book(body);

/** Whole-series clashes (R-SCH-04) incl. after DST; keyed without idempotency key and invoice. */
export const bookingCheckQuery = (body: BookingRequest, mode: BookingMode = 'admin') => {
  const key: Partial<BookingRequest> = { ...body };
  delete key.clientRequestId;
  delete key.invoice; // the check never needs the proof
  delete key.meetingLink; // nor the link: typing it never re-checks
  return queryOptions({
    queryKey: bookingKeys.check(mode, JSON.stringify(key)),
    queryFn: () => bookingCallsOf[mode].check(body),
    retry: false,
  });
};

/** `pkg` none is a trial (R-SUB-01); `teacherId` + `startsAt` preselect a gap; makeup R-SCH-10. */
export interface BookSearch {
  studentId?: string;
  leadId?: string;
  phone?: string;
  name?: string;
  pkg?: PackageSize;
  teacherId?: string;
  startsAt?: string;
  kind?: BookingKind;
  missedLessonId?: string;
}

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseBookSearch(s: Record<string, unknown>): BookSearch {
  const out: BookSearch = { ...hintOf(s) };
  const studentId = text(s.studentId);
  const leadId = text(s.leadId);
  if (studentId) {
    out.studentId = studentId;
    const kind = BOOKING_KINDS.find((k) => k === s.kind);
    const missed = text(s.missedLessonId);
    if (kind) out.kind = kind;
    if (kind === 'makeup' && missed && UUID.test(missed)) out.missedLessonId = missed;
  } else if (leadId) {
    out.leadId = leadId;
    const phone = text(s.phone);
    const name = text(s.name);
    const pkg = PACKAGE_SIZES.find((p) => p === String(s.pkg));
    if (phone) out.phone = phone;
    if (name) out.name = name;
    if (pkg) out.pkg = pkg;
  }
  return out;
}

/** The calendar's free-gap hint: a teacher uuid, and its start (an instant) only with it. */
function hintOf(s: Record<string, unknown>): Pick<BookSearch, 'teacherId' | 'startsAt'> {
  const teacherId = text(s.teacherId);
  if (!teacherId || !UUID.test(teacherId)) return {};
  const at = Date.parse(text(s.startsAt) ?? '');
  return Number.isNaN(at) ? { teacherId } : { teacherId, startsAt: new Date(at).toISOString() };
}
