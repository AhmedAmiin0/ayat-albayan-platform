import { id } from '@ab/core';
import { CONFLICT_KINDS, type Conflict } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import { whenIn } from '@/core/lib/clock';
import { ApiError, t } from '@ab/mobile-kit';
import { sharedText } from '@/core/lib/course-shared';
import { isOffline } from '@/core/lib/money/payment-errors';
import type { StudentLabel as Candidate } from '@ab/shared';
import { z } from 'zod';

// What a failed POST /booking means for the trial wizard (docs/10 §3: clients switch on `code`).

export type BookFailure =
  /** 409 conflict: one line per clash, then a prompt to pick another time. */
  | { kind: 'conflict'; lines: string[] }
  /** 409 duplicate_student: the family has a similar-named child (R-STU-03). */
  | { kind: 'duplicate'; candidates: Candidate[] }
  /** The invoice is missing, unusable or gone from WhatsApp: back to the invoice step. */
  | { kind: 'invoice'; text: string }
  /** Another family's invoice was refused: fixed beside that family's receipt on the review. */
  | { kind: 'familyInvoice'; studentId: string; text: string }
  | { kind: 'error'; text: string };

// Every booking/lesson domain code (booking.error.*, lessons.error.*), like web's ERROR_TEXT: the course
// guard also answers date_in_past, no_occurrences, not_your_student, student_not_found.
const messages: Record<string, string | undefined> = { ...t.lessons.error, ...t.booking.error };
// A group's other-family invoices are picked on the review, so their refusals stay there.
const FAMILY_CODES: ReadonlySet<string> = new Set([
  'invoice_family',
  'invoice_family_missing',
  'invoice_family_twice',
]);
const isInvoiceCode = (code: string) =>
  !FAMILY_CODES.has(code) && (code.startsWith('invoice_') || code === 'media_expired');

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function isConflict(v: unknown): v is Conflict {
  return (
    isRecord(v) && CONFLICT_KINDS.some((k) => k === v['kind']) && typeof v['startsAt'] === 'string'
  );
}

function toCandidate(v: unknown): Candidate | null {
  if (!isRecord(v) || typeof v['id'] !== 'string' || typeof v['name'] !== 'string') return null;
  return { id: v['id'], name: v['name'], code: typeof v['code'] === 'string' ? v['code'] : null };
}

/** In the viewer's tz. */
export function conflictLine(c: Conflict, cycle: ClockCycle, tz: string): string {
  return t.booking.conflict[c.kind].replace(
    '{when}',
    whenIn(new Date(c.startsAt), tz, cycle),
  );
}

// The API names another family's refused file by one of its booked students, beside `code`.
const codedBody = z.object({ code: z.string(), studentId: id().optional().catch(undefined) });

const textFailure = (text: string): BookFailure => ({ kind: 'error', text });

const invoiceFailure = (text: string, studentId?: string): BookFailure =>
  studentId === undefined ? { kind: 'invoice', text } : { kind: 'familyInvoice', studentId, text };

/** The API's own refusal (invoice, makeup, the course guard): its code has a line in messages. */
function codedFailure(body: unknown): BookFailure | null {
  const coded = codedBody.safeParse(body).data;
  const text = messages[coded?.code ?? ''];
  if (coded === undefined || text === undefined) return null;
  return isInvoiceCode(coded.code)
    ? invoiceFailure(text, coded.studentId)
    : { kind: 'error', text };
}

/** The 409s that carry data: the clashes, or the similar-named children. */
function conflictFailure(
  body: Record<string, unknown>,
  cycle: ClockCycle,
  tz: string,
): BookFailure | null {
  const list = (key: string): unknown[] => {
    const v = body[key];
    return Array.isArray(v) ? v : [];
  };
  if (body['code'] === 'conflict') {
    const lines = list('conflicts').filter(isConflict).map((c) => conflictLine(c, cycle, tz));
    return { kind: 'conflict', lines };
  }
  const candidates = list('candidates')
    .map(toCandidate)
    .filter((c): c is Candidate => c !== null);
  if (body['code'] === 'duplicate_student' && candidates.length > 0) {
    return { kind: 'duplicate', candidates };
  }
  return null;
}

/** The API refused on purpose with a code it explains (a guard: course_exists…), not a failure to retry. */
export function isCodedRefusal(error: unknown): boolean {
  return error instanceof ApiError && codedFailure(error.body) !== null;
}

/** `cycle`, `tz`: the screen's (useClockCycle, useViewerTz), for the clash lines. */
export function bookFailure(error: unknown, cycle: ClockCycle, tz: string): BookFailure {
  if (isOffline(error)) return { kind: 'error', text: t.booking.mobile.offline };
  if (!(error instanceof ApiError) || !isRecord(error.body)) {
    return { kind: 'error', text: t.common.error };
  }
  const shared = sharedText(error, { cycle, tz });
  const coded = shared === null ? codedFailure(error.body) : textFailure(shared);
  if (coded) return coded;
  const data = error.status === 409 ? conflictFailure(error.body, cycle, tz) : null;
  return data ?? { kind: 'error', text: t.common.error };
}
