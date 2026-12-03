import { bookingInvoiceInput } from '@ab/client-core';
import { registrationStatus } from '@ab/shared';
import { normalizePhone, type PhoneResult } from '@ab/core';
import { dayTimesFromPicks } from '@ab/schedule';
import type { BookingRequest } from '@ab/shared';
import type { InvoiceDraft, InvoiceInput } from '@/booking/shared/contract';
import { isOutside, type StudentChoice, type TrialDraft } from '@/booking/trial/lib/draft';
import { picksOf } from '@/booking/shared/picks';
import { ruleFromSlot } from '@/booking/shared/slots';
import { z } from 'zod';

interface BodyOptions {
  /** Idempotency key, the same on every retry of this wizard (rule 8). */
  requestId: string;
  choice?: StudentChoice;
}

/** Invoice for the API: the upload's signed path, or the chat message to copy. */
export const toInvoiceInput: (invoice: InvoiceDraft) => InvoiceInput = bookingInvoiceInput;

/**
 * The rule's timing: a trial one lesson on the slot's local day (invariant 4); a package every
 * pick's weekday from the earliest pick, with `dayTimes` for the days at another time.
 */
function ruleTiming(d: TrialDraft, startsAt: string) {
  const picked = d.kind === 'package' ? dayTimesFromPicks(picksOf(d), d.tz) : null;
  if (!picked) {
    const rule = ruleFromSlot(startsAt, d.tz);
    return {
      byday: [rule.weekday],
      startTimeLocal: rule.startTimeLocal,
      startsOn: rule.startsOn,
      startsAt,
    };
  }
  const { dayTimes, ...rest } = picked;
  return { ...rest, ...(dayTimes.length > 0 ? { dayTimes } : {}) };
}

type ValidPhone = Extract<PhoneResult, { ok: true }>;

interface BaseOptions {
  teacherId: string;
  startsAt: string;
  requestId: string;
}

const existingChoice = z.object({ existingId: z.string() });

function bookingBase(d: TrialDraft, o: BaseOptions) {
  return {
    kind: d.kind,
    teacherId: o.teacherId,
    // byday, startTimeLocal, startsOn, startsAt (+ dayTimes)
    ...ruleTiming(d, o.startsAt),
    tz: d.tz,
    durationMin: d.durationMin,
    package: d.pkg,
    clientRequestId: o.requestId,
    leadId: d.leadId,
    ...(isOutside(d) ? { outsideHours: true } : {}),
    // The API answers 400 invoice_required when a package arrives without one.
    ...(d.kind !== 'trial' && d.invoice ? { invoice: toInvoiceInput(d.invoice) } : {}),
  };
}

function guardianOf(d: TrialDraft, phone: ValidPhone) {
  return {
    name: d.guardianName.trim(),
    phone_e164: phone.e164,
    tz: d.tz,
    country: phone.country,
    ...(d.source ? { source: d.source } : {}),
  };
}

/** Trial rule ends on its day (invariant 4); a child is active only on payment (docs/18 row 1). */
export function toBookingRequest(d: TrialDraft, o: BodyOptions): BookingRequest | null {
  const phone = normalizePhone(d.phone);
  if (!d.teacher || !d.startsAt || !phone.ok) return null;
  const base = bookingBase(d, { teacherId: d.teacher.id, startsAt: d.startsAt, ...o });
  const existing = existingChoice.safeParse(o.choice).data;
  if (existing) return { ...base, studentIds: [existing.existingId] };
  const force = o.choice ? { force: true } : {};
  return { ...base, newStudent: newStudent(d), guardian: guardianOf(d, phone), ...force };
}

function newStudent(d: TrialDraft) {
  return {
    name: d.studentName.trim(),
    ...(d.age.trim() ? { age: Number(d.age.trim()) } : {}),
    ...(d.studentGender ? { gender: d.studentGender } : {}),
    program: d.program,
    tz: d.tz,
    status: registrationStatus(d.pkg === 'trial'),
    teacher_gender_pref: d.gender,
    // Only a self contact is sent; absent means the column default, the guardian (false).
    ...(d.contactIsSelf ? { contact_is_self: true } : {}),
  };
}
