import type { TemplateNumberSyncView } from '@ab/shared';
import { z } from 'zod';
import { ApiError, t } from '@ab/web-kit';

// docs/23c decision 9: every endpoint code maps to text through one lookup map.

const s = t.numbers.templateSync;
const ERRORS: Record<string, string | undefined> = s.errors;

/** A refused call's body: its code (ours) or Nest's message, and the detail some codes carry. */
const bodySchema = z
  .object({
    code: z.string(),
    message: z.string(),
    scope: z.string(),
    meta_message: z.string(),
  })
  .partial();

/** The refused call's body as parsed; {} for a non-API failure or another shape. */
const bodyOf = (error: unknown) =>
  (error instanceof ApiError ? bodySchema.safeParse(error.body).data : undefined) ?? {};

type SyncResult = Pick<
  TemplateNumberSyncView,
  'ok' | 'error' | 'message' | 'meta_count' | 'synced' | 'line'
>;

/** Unknown codes fall back to a generic error. */
export function syncCodeText(code: string | undefined, detail?: string): string {
  const text = ERRORS[code ?? ''] ?? t.numbers.errors.generic;
  return s.failed.replace('{{error}}', text.replace('{{message}}', detail ?? '—'));
}

/** Nest's bare 403 (`{ message: 'Forbidden' }`, a permission lost mid-session): «forbidden». */
const refusedAs = (error: unknown, code: string | undefined): string | undefined =>
  ERRORS[code ?? ''] || !(error instanceof ApiError && error.status === 403) ? code : 'forbidden';

/** A refused sync call (403 guard, 404, 409, 502…) in words. */
export function syncErrorText(error: unknown): string {
  const body = bodyOf(error);
  const code = refusedAs(error, body.code ?? body.message);
  return syncCodeText(code, body.scope ?? body.meta_message);
}

/** A sync's answer: what it found (naming the line when the line's sync ran), or why it failed. */
export function syncResultText(sync: SyncResult): string {
  if (!sync.ok) return syncCodeText(sync.error, sync.message);
  const done = sync.line ? s.doneLine.replace('{{line}}', t.enums.waLine[sync.line]) : s.done;
  return done
    .replace('{{meta}}', String(sync.meta_count))
    .replace('{{synced}}', String(sync.synced));
}

interface SyncState {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  data?: SyncResult | undefined;
}

/** The line under the sync button: busy, the refusal, the answer, or nothing before a run. */
export function syncLineText(sync: SyncState): string {
  if (sync.isPending) return s.busy;
  if (sync.isError) return syncErrorText(sync.error);
  return sync.data ? syncResultText(sync.data) : '';
}
