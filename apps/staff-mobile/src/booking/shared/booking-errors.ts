import { conflictSchema, type Conflict } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import { whenIn } from '@/core/lib/clock';
import { ApiError, t } from '@ab/mobile-kit';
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
  | { kind: 'error'; text: string };

// Every booking/lesson domain code, like the web's ERROR_TEXT: the course guard also answers
// date_in_past, no_occurrences, not_your_student, student_not_found.
const messages: Record<string, string | undefined> = { ...t.lessons.error, ...t.booking.error };
const isInvoiceCode = (code: string) => code.startsWith('invoice_') || code === 'media_expired';

const clashSchema = conflictSchema.pick({ kind: true, startsAt: true });
const candidateSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string().nullable().catch(null),
});
const errorBody = z.object({
  code: z.unknown(),
  conflicts: z.array(z.unknown()).catch([]),
  candidates: z.array(z.unknown()).catch([]),
});
type ErrorBody = z.infer<typeof errorBody>;

/** Only the entries the schema accepts: junk ones in an error body are dropped, not fatal. */
function parsedEach<T>(schema: z.ZodType<T>, list: unknown[]): T[] {
  return list.flatMap((v) => {
    const parsed = schema.safeParse(v);
    return parsed.success ? [parsed.data] : [];
  });
}

function apiBody(error: unknown): ErrorBody | undefined {
  return error instanceof ApiError ? errorBody.safeParse(error.body).data : undefined;
}

type Clash = z.infer<typeof clashSchema>;

function clashLine(c: Clash, cycle: ClockCycle, tz: string): string {
  return t.booking.conflict[c.kind].replace('{when}', whenIn(new Date(c.startsAt), tz, cycle));
}

/** In the viewer's tz. */
export function conflictLine(c: Conflict, cycle: ClockCycle, tz: string): string {
  return clashLine(c, cycle, tz);
}

/** The API's own refusal (invoice, makeup, the course guard): its code has a line in messages. */
function codedFailure(code: unknown): BookFailure | null {
  const text = typeof code === 'string' ? messages[code] : undefined;
  if (typeof code !== 'string' || text === undefined) return null;
  return { kind: isInvoiceCode(code) ? 'invoice' : 'error', text };
}

/** The 409s that carry data: the clashes, or the similar-named children. */
function conflictFailure(body: ErrorBody, cycle: ClockCycle, tz: string): BookFailure | null {
  if (body.code === 'conflict') {
    const lines = parsedEach(clashSchema, body.conflicts).map((c) => clashLine(c, cycle, tz));
    return { kind: 'conflict', lines };
  }
  const candidates = parsedEach(candidateSchema, body.candidates);
  const isDuplicate = body.code === 'duplicate_student' && candidates.length > 0;
  return isDuplicate ? { kind: 'duplicate', candidates } : null;
}

/** A deliberate refusal with an explained code (a guard: course_exists…), not one to retry. */
export function isCodedRefusal(error: unknown): boolean {
  const body = apiBody(error);
  return body !== undefined && codedFailure(body.code) !== null;
}

function bodyFailure(error: ApiError, cycle: ClockCycle, tz: string): BookFailure | null {
  const body = errorBody.safeParse(error.body).data;
  if (body === undefined) return null;
  const coded = codedFailure(body.code);
  return coded ?? (error.status === 409 ? conflictFailure(body, cycle, tz) : null);
}

/** `cycle`, `tz`: the screen's (useClockCycle, useViewerTz), for the clash lines. */
export function bookFailure(error: unknown, cycle: ClockCycle, tz: string): BookFailure {
  if (isOffline(error)) return { kind: 'error', text: t.booking.mobile.offline };
  const failure = error instanceof ApiError ? bodyFailure(error, cycle, tz) : null;
  return failure ?? { kind: 'error', text: t.common.error };
}
