import { broadcastCountsSchema, type BroadcastCounts } from '@ab/shared';
import { z } from 'zod';
import { apiErrorCode, ApiError } from '../../../../core/http';
import type { BroadcastErrorWords } from './crm-broadcasts-api.types';

const changedBody = z
  .looseObject({ code: z.literal('estimate_changed') })
  .and(broadcastCountsSchema);

/** The new counts of a 409 estimate_changed; null for any other failure (rule 9). */
export function estimateChangedOf(error: unknown): BroadcastCounts | null {
  const body = error instanceof ApiError ? changedBody.safeParse(error.body) : null;
  return body?.success ? { total: body.data.total, left_out: body.data.left_out } : null;
}

/** A refused campaign write in words: its own line, else the load error, never a code. */
export function broadcastErrorText(
  error: unknown,
  words: BroadcastErrorWords,
  ask: { seen?: number } = {},
): string {
  const changed = estimateChangedOf(error);
  if (changed !== null)
    return words.estimateChanged
      .replace('{n}', String(changed.total))
      .replace('{old}', String(ask.seen ?? 0));
  const code = apiErrorCode(error);
  return (code === null ? undefined : words.errors[code]) ?? words.errors.load;
}
